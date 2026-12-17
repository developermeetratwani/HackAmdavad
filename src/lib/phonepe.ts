import { constantTimeEqual, sha256Hex, utf8ToBase64 } from '@/lib/crypto-utils';
import { EffectiveIntegrationsConfig } from '@/lib/settings';

export interface InitiatePhonePeInput {
  merchantOrderId: string;
  amountPaise: number;
  redirectUrl: string;
  callbackUrl: string;
  merchantUserId: string;
  mobileNumber: string;
  metaInfo?: {
    udf1?: string;
    udf2?: string;
    udf3?: string;
    udf4?: string;
  };
}

export interface InitiatePhonePeResult {
  ok: boolean;
  providerMode: 'simulator' | 'phonepe_v1' | 'phonepe_v2';
  redirectUrl?: string;
  phonepeOrderId?: string;
  error?: string;
}

export interface PhonePeStatusResult {
  state: 'COMPLETED' | 'PENDING' | 'FAILED' | 'EXPIRED' | 'ERROR';
  phonepeTransactionId?: string | null;
  paymentMode?: string | null;
  amountPaise?: number;
  raw?: unknown;
  error?: string;
}

interface CachedV2Token {
  cacheKey: string;
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: CachedV2Token | null = null;

function getV2Endpoints(env: 'sandbox' | 'production') {
  if (env === 'production') {
    return {
      oauthUrl: 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token',
      payUrl: 'https://api.phonepe.com/apis/pg/checkout/v2/pay',
      statusBase: 'https://api.phonepe.com/apis/pg/checkout/v2/order',
    };
  }
  return {
    oauthUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token',
    payUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay',
    statusBase:
      'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/order',
  };
}

function getV1Endpoints(env: 'sandbox' | 'production') {
  if (env === 'production') {
    return {
      payUrl: 'https://api.phonepe.com/apis/hermes/pg/v1/pay',
      statusBase: 'https://api.phonepe.com/apis/hermes/pg/v1/status',
    };
  }
  return {
    payUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/pay',
    statusBase: 'https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/status',
  };
}

export async function getPhonePeV2AccessToken(
  cfg: EffectiveIntegrationsConfig
): Promise<{ ok: boolean; token?: string; error?: string }> {
  if (!cfg.phonepeClientId || !cfg.phonepeClientSecret) {
    return {
      ok: false,
      error:
        'PhonePe v2 credentials (PHONEPE_CLIENT_ID & PHONEPE_CLIENT_SECRET) are not configured yet.',
    };
  }

  const cacheKey = `${cfg.phonepeEnv}:${cfg.phonepeClientId}:${cfg.phonepeClientVersion}`;
  if (
    cachedToken &&
    cachedToken.cacheKey === cacheKey &&
    cachedToken.expiresAtMs > Date.now() + 60_000
  ) {
    return { ok: true, token: cachedToken.accessToken };
  }

  const endpoints = getV2Endpoints(cfg.phonepeEnv);
  const body = new URLSearchParams({
    client_id: cfg.phonepeClientId,
    client_version: cfg.phonepeClientVersion || '1',
    client_secret: cfg.phonepeClientSecret,
    grant_type: 'client_credentials',
  });

  try {
    const res = await fetch(endpoints.oauthUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const data = (await res.json()) as {
      access_token?: string;
      expires_at?: number;
      expires_in?: number;
      message?: string;
      error?: string;
    };

    if (!res.ok || !data.access_token) {
      return {
        ok: false,
        error:
          data.message || data.error || `PhonePe OAuth error (${res.status})`,
      };
    }

    const expiresAtMs = data.expires_at
      ? data.expires_at * 1000
      : Date.now() + (data.expires_in || 3600) * 1000;

    cachedToken = {
      cacheKey,
      accessToken: data.access_token,
      expiresAtMs,
    };

    return { ok: true, token: data.access_token };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to connect to PhonePe OAuth.',
    };
  }
}

export async function initiatePhonePePayment(
  cfg: EffectiveIntegrationsConfig,
  input: InitiatePhonePeInput,
  baseUrl: string
): Promise<InitiatePhonePeResult> {
  if (cfg.phonepeMode === 'simulator') {
    return {
      ok: true,
      providerMode: 'simulator',
      redirectUrl: `${baseUrl}/pay/sandbox/${encodeURIComponent(input.merchantOrderId)}`,
    };
  }

  if (cfg.phonepeMode === 'phonepe_v2') {
    const tokenResult = await getPhonePeV2AccessToken(cfg);
    if (!tokenResult.ok || !tokenResult.token) {
      return {
        ok: false,
        providerMode: 'phonepe_v2',
        error: tokenResult.error,
      };
    }

    const endpoints = getV2Endpoints(cfg.phonepeEnv);
    const payload = {
      merchantOrderId: input.merchantOrderId,
      amount: input.amountPaise,
      expireAfter: 1200,
      metaInfo: input.metaInfo || {},
      paymentFlow: {
        type: 'PG_CHECKOUT',
        message: 'Amdavad Hacks 2027 Registration Ticket',
        merchantUrls: {
          redirectUrl: input.redirectUrl,
        },
      },
    };

    try {
      const res = await fetch(endpoints.payUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `O-Bearer ${tokenResult.token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        orderId?: string;
        redirectUrl?: string;
        message?: string;
        code?: string;
      };

      if (!res.ok || !data.redirectUrl) {
        return {
          ok: false,
          providerMode: 'phonepe_v2',
          error:
            data.message ||
            data.code ||
            `PhonePe v2 checkout initiation failed (${res.status}).`,
        };
      }

      return {
        ok: true,
        providerMode: 'phonepe_v2',
        redirectUrl: data.redirectUrl,
        phonepeOrderId: data.orderId,
      };
    } catch (err) {
      return {
        ok: false,
        providerMode: 'phonepe_v2',
        error:
          err instanceof Error
            ? err.message
            : 'Network error calling PhonePe v2 pay endpoint.',
      };
    }
  }

  // PhonePe PG v1 (Salt Key / X-VERIFY)
  if (!cfg.phonepeMerchantId || !cfg.phonepeSaltKey) {
    return {
      ok: false,
      providerMode: 'phonepe_v1',
      error:
        'PhonePe v1 credentials (PHONEPE_MERCHANT_ID & PHONEPE_SALT_KEY) are not configured yet.',
    };
  }

  const v1Endpoints = getV1Endpoints(cfg.phonepeEnv);
  const v1Payload = {
    merchantId: cfg.phonepeMerchantId,
    merchantTransactionId: input.merchantOrderId,
    merchantUserId: input.merchantUserId,
    amount: input.amountPaise,
    redirectUrl: input.redirectUrl,
    redirectMode: 'REDIRECT',
    callbackUrl: input.callbackUrl,
    mobileNumber: input.mobileNumber.replace(/\D/g, '').slice(-10),
    paymentInstrument: {
      type: 'PAY_PAGE',
    },
  };

  const base64Payload = utf8ToBase64(JSON.stringify(v1Payload));
  const checksum = await sha256Hex(
    `${base64Payload}/pg/v1/pay${cfg.phonepeSaltKey}`
  );
  const xVerify = `${checksum}###${cfg.phonepeSaltIndex || '1'}`;

  try {
    const res = await fetch(v1Endpoints.payUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify,
      },
      body: JSON.stringify({ request: base64Payload }),
    });

    const data = (await res.json()) as {
      success?: boolean;
      code?: string;
      message?: string;
      data?: {
        instrumentResponse?: {
          redirectInfo?: {
            url?: string;
          };
        };
      };
    };

    const redirectUrl = data?.data?.instrumentResponse?.redirectInfo?.url;
    if (!res.ok || !data.success || !redirectUrl) {
      return {
        ok: false,
        providerMode: 'phonepe_v1',
        error:
          data.message ||
          data.code ||
          `PhonePe v1 checkout failed (${res.status}).`,
      };
    }

    return {
      ok: true,
      providerMode: 'phonepe_v1',
      redirectUrl,
    };
  } catch (err) {
    return {
      ok: false,
      providerMode: 'phonepe_v1',
      error:
        err instanceof Error
          ? err.message
          : 'Network error calling PhonePe v1 pay endpoint.',
    };
  }
}

export async function checkPhonePeOrderStatus(
  cfg: EffectiveIntegrationsConfig,
  merchantOrderId: string,
  providerMode: 'simulator' | 'phonepe_v1' | 'phonepe_v2'
): Promise<PhonePeStatusResult> {
  if (providerMode === 'simulator') {
    return {
      state: 'PENDING',
      error:
        'Simulator payments are finalized via /api/payments/sandbox/complete.',
    };
  }

  if (providerMode === 'phonepe_v2') {
    const tokenResult = await getPhonePeV2AccessToken(cfg);
    if (!tokenResult.ok || !tokenResult.token) {
      return { state: 'ERROR', error: tokenResult.error };
    }

    const endpoints = getV2Endpoints(cfg.phonepeEnv);
    try {
      const res = await fetch(
        `${endpoints.statusBase}/${encodeURIComponent(merchantOrderId)}/status?details=false`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `O-Bearer ${tokenResult.token}`,
          },
        }
      );

      const data = (await res.json()) as {
        state?: string;
        amount?: number;
        orderId?: string;
        paymentDetails?: Array<{
          transactionId?: string;
          paymentMode?: string;
          state?: string;
        }>;
        message?: string;
      };

      if (!res.ok) {
        return {
          state: 'ERROR',
          raw: data,
          error: data.message || `PhonePe status error (${res.status})`,
        };
      }

      const firstDetail = data.paymentDetails?.[0];
      if (data.state === 'COMPLETED') {
        return {
          state: 'COMPLETED',
          phonepeTransactionId:
            firstDetail?.transactionId || data.orderId || null,
          paymentMode: firstDetail?.paymentMode || 'PHONEPE_V2',
          amountPaise: data.amount,
          raw: data,
        };
      }
      if (data.state === 'FAILED' || data.state === 'EXPIRED') {
        return {
          state: data.state,
          phonepeTransactionId:
            firstDetail?.transactionId || data.orderId || null,
          paymentMode: firstDetail?.paymentMode || 'PHONEPE_V2',
          amountPaise: data.amount,
          raw: data,
        };
      }
      return {
        state: 'PENDING',
        phonepeTransactionId:
          firstDetail?.transactionId || data.orderId || null,
        amountPaise: data.amount,
        raw: data,
      };
    } catch (err) {
      return {
        state: 'ERROR',
        error: err instanceof Error ? err.message : 'Status check failed.',
      };
    }
  }

  // PhonePe PG v1 Status Check
  if (!cfg.phonepeMerchantId || !cfg.phonepeSaltKey) {
    return { state: 'ERROR', error: 'PhonePe v1 credentials missing.' };
  }

  const v1Endpoints = getV1Endpoints(cfg.phonepeEnv);
  const pathSegment = `/pg/v1/status/${cfg.phonepeMerchantId}/${merchantOrderId}`;
  const checksum = await sha256Hex(`${pathSegment}${cfg.phonepeSaltKey}`);
  const xVerify = `${checksum}###${cfg.phonepeSaltIndex || '1'}`;

  try {
    const res = await fetch(
      `${v1Endpoints.statusBase}/${encodeURIComponent(cfg.phonepeMerchantId)}/${encodeURIComponent(merchantOrderId)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-VERIFY': xVerify,
          'X-MERCHANT-ID': cfg.phonepeMerchantId,
        },
      }
    );

    const data = (await res.json()) as {
      success?: boolean;
      code?: string;
      message?: string;
      data?: {
        transactionId?: string;
        amount?: number;
        state?: string;
        paymentInstrument?: { type?: string };
      };
    };

    if (data.code === 'PAYMENT_SUCCESS' || data.data?.state === 'COMPLETED') {
      return {
        state: 'COMPLETED',
        phonepeTransactionId: data.data?.transactionId || null,
        paymentMode: data.data?.paymentInstrument?.type || 'PHONEPE_V1',
        amountPaise: data.data?.amount,
        raw: data,
      };
    }

    if (data.code === 'PAYMENT_EXPIRED' || data.data?.state === 'EXPIRED') {
      return {
        state: 'EXPIRED',
        phonepeTransactionId: data.data?.transactionId || null,
        raw: data,
        error: data.message || data.code || 'Payment session expired.',
      };
    }

    if (
      data.code === 'PAYMENT_ERROR' ||
      data.code === 'PAYMENT_DECLINED' ||
      data.code === 'TRANSACTION_NOT_FOUND' ||
      data.data?.state === 'FAILED'
    ) {
      return {
        state: 'FAILED',
        phonepeTransactionId: data.data?.transactionId || null,
        raw: data,
        error: data.message || data.code,
      };
    }

    return {
      state: 'PENDING',
      phonepeTransactionId: data.data?.transactionId || null,
      raw: data,
    };
  } catch (err) {
    return {
      state: 'ERROR',
      error: err instanceof Error ? err.message : 'Status check failed.',
    };
  }
}

export async function verifyPhonePeV1WebhookSignature(
  cfg: EffectiveIntegrationsConfig,
  base64Response: string,
  xVerifyHeader: string | null
): Promise<boolean> {
  if (!cfg.phonepeSaltKey || !xVerifyHeader) return false;
  const expectedChecksum = await sha256Hex(
    `${base64Response}${cfg.phonepeSaltKey}`
  );
  const expected = `${expectedChecksum}###${cfg.phonepeSaltIndex || '1'}`;
  return constantTimeEqual(expected, xVerifyHeader.trim());
}

export async function verifyPhonePeV2WebhookAuth(
  cfg: EffectiveIntegrationsConfig,
  authHeader: string | null
): Promise<boolean> {
  if (!cfg.phonepeWebhookUsername || !cfg.phonepeWebhookPassword) {
    // Allow fallback status re-verification from PhonePe status API when webhook credentials aren't set
    return false;
  }
  if (!authHeader) return false;
  const expected = await sha256Hex(
    `${cfg.phonepeWebhookUsername}:${cfg.phonepeWebhookPassword}`
  );
  const normalized = authHeader
    .replace(/^SHA256\s+/i, '')
    .trim()
    .toLowerCase();
  return constantTimeEqual(expected.toLowerCase(), normalized);
}
