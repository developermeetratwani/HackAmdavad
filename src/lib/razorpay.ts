import {
  constantTimeEqual,
  generateRandomCode,
  hmacSha256Hex,
  utf8ToBase64,
} from '@/lib/crypto-utils';
import { isCloudflareWorkersRuntime } from '@/lib/mongodb';
import { RazorpayEnv } from '@/types/registration';

export const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';
export const RAZORPAY_ORDERS_URL = `${RAZORPAY_API_BASE}/orders`;
export const RAZORPAY_PAYMENTS_URL = `${RAZORPAY_API_BASE}/payments`;
export const MIN_RAZORPAY_AMOUNT_PAISE = 100;
export const MAX_RAZORPAY_RECEIPT_LENGTH = 40;

const CURRENCY_REGEX = /^[A-Z]{3}$/;

export interface RazorpayCredentials {
  keyId: string;
  keySecret: string;
}

export interface CreateRazorpayOrderInput {
  amount: unknown;
  currency?: unknown;
  receipt?: unknown;
  notes?: unknown;
}

export interface CreatedRazorpayOrder {
  order_id: string;
  amount: number;
  currency: string;
}

export type CreateRazorpayOrderResult =
  | { ok: true; order: CreatedRazorpayOrder }
  | { ok: false; statusCode: 400 | 401 | 500; error: string };

export type VerifyRazorpaySignatureResult =
  | { ok: true; verified: boolean }
  | { ok: false; statusCode: 500; error: string };

export interface RazorpayOrderStatusResult {
  state: 'COMPLETED' | 'PENDING' | 'FAILED' | 'ERROR';
  razorpayPaymentId?: string | null;
  paymentMode?: string | null;
  amountPaise?: number;
  raw?: unknown;
  error?: string;
}

interface RazorpayErrorShape {
  statusCode?: unknown;
  status?: unknown;
  error?: {
    code?: unknown;
    description?: unknown;
    reason?: unknown;
  };
  message?: unknown;
}

export function getRazorpayCredentials(
  override?: Partial<RazorpayCredentials>
): RazorpayCredentials {
  return {
    keyId: override?.keyId?.trim() || process.env.RAZORPAY_KEY_ID?.trim() || '',
    keySecret:
      override?.keySecret?.trim() ||
      process.env.RAZORPAY_KEY_SECRET?.trim() ||
      '',
  };
}

export function inferRazorpayEnv(keyId: string | undefined): RazorpayEnv {
  return keyId?.trim().startsWith('rzp_live_') ? 'live' : 'test';
}

export function generateReceiptId(prefix = 'AH27RZP'): string {
  const timePart = Date.now().toString(36).toUpperCase();
  const randPart = generateRandomCode(10);
  return `${prefix}_${timePart}_${randPart}`.slice(
    0,
    MAX_RAZORPAY_RECEIPT_LENGTH
  );
}

function sanitizeNotes(
  raw: unknown
): Record<string, string | number> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const out: Record<string, string | number> = {};
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, 15);
  for (const [k, v] of entries) {
    const key = k.trim().slice(0, 40);
    if (!key) continue;
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[key] = v;
    } else if (typeof v === 'string') {
      out[key] = v.slice(0, 256);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function classifyRazorpayError(err: unknown): {
  statusCode: 401 | 500;
  error: string;
} {
  const shape = (
    err && typeof err === 'object' ? err : {}
  ) as RazorpayErrorShape;
  const httpStatus =
    typeof shape.statusCode === 'number'
      ? shape.statusCode
      : typeof shape.status === 'number'
        ? shape.status
        : 0;
  const description =
    typeof shape.error?.description === 'string'
      ? shape.error.description
      : typeof shape.message === 'string'
        ? shape.message
        : err instanceof Error
          ? err.message
          : '';
  const code = typeof shape.error?.code === 'string' ? shape.error.code : '';

  const isAuthFailure =
    httpStatus === 401 ||
    httpStatus === 403 ||
    code === 'UNAUTHORIZED' ||
    /authentication failed/i.test(description);

  if (isAuthFailure) {
    return {
      statusCode: 401,
      error:
        description ||
        'Razorpay authentication failed. Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    };
  }

  return {
    statusCode: 500,
    error: description || 'Failed to communicate with Razorpay API.',
  };
}

export async function createRazorpayOrder(
  input: CreateRazorpayOrderInput,
  credentialsOverride?: Partial<RazorpayCredentials>
): Promise<CreateRazorpayOrderResult> {
  const amount =
    typeof input.amount === 'number'
      ? input.amount
      : typeof input.amount === 'string' && input.amount.trim() !== ''
        ? Number(input.amount)
        : NaN;

  if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Amount must be an integer value in paise (e.g., 9900 for ₹99).',
    };
  }

  if (amount < MIN_RAZORPAY_AMOUNT_PAISE) {
    return {
      ok: false,
      statusCode: 400,
      error: `Minimum order amount is ${MIN_RAZORPAY_AMOUNT_PAISE} paise (₹1).`,
    };
  }

  const rawCurrency =
    input.currency === undefined ||
    input.currency === null ||
    input.currency === ''
      ? 'INR'
      : input.currency;
  if (typeof rawCurrency !== 'string') {
    return {
      ok: false,
      statusCode: 400,
      error: 'Currency must be a 3-letter ISO currency code (e.g., INR).',
    };
  }
  const currency = rawCurrency.trim().toUpperCase();
  if (!CURRENCY_REGEX.test(currency)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Currency must be a valid 3-letter ISO currency code (e.g., INR).',
    };
  }

  let receipt: string;
  if (
    input.receipt === undefined ||
    input.receipt === null ||
    input.receipt === ''
  ) {
    receipt = generateReceiptId();
  } else if (typeof input.receipt === 'string') {
    const trimmed = input.receipt.trim();
    if (trimmed.length > MAX_RAZORPAY_RECEIPT_LENGTH) {
      return {
        ok: false,
        statusCode: 400,
        error: `Receipt must be ${MAX_RAZORPAY_RECEIPT_LENGTH} characters or fewer.`,
      };
    }
    receipt = trimmed || generateReceiptId();
  } else {
    return {
      ok: false,
      statusCode: 400,
      error: 'Receipt must be a string.',
    };
  }

  const notes = sanitizeNotes(input.notes);
  const { keyId, keySecret } = getRazorpayCredentials(credentialsOverride);

  if (!keyId || !keySecret) {
    return {
      ok: false,
      statusCode: 401,
      error:
        'Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    };
  }

  const payload = {
    amount,
    currency,
    receipt,
    ...(notes ? { notes } : {}),
  };

  try {
    // Use native fetch on Cloudflare Workers (axios Node adapter is incompatible with workerd)
    if (isCloudflareWorkersRuntime()) {
      const authToken = utf8ToBase64(`${keyId}:${keySecret}`);
      const res = await fetch(RAZORPAY_ORDERS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { code?: string; description?: string };
      };

      if (!res.ok || !data.id) {
        const classified = classifyRazorpayError({
          statusCode: res.status,
          error: data.error,
        });
        return { ok: false, ...classified };
      }

      return {
        ok: true,
        order: {
          order_id: data.id,
          amount: typeof data.amount === 'number' ? data.amount : amount,
          currency: data.currency || currency,
        },
      };
    }

    const { default: Razorpay } = await import('razorpay');
    const client = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    const created = await client.orders.create(payload);

    return {
      ok: true,
      order: {
        order_id: created.id,
        amount:
          typeof created.amount === 'number'
            ? created.amount
            : Number(created.amount),
        currency: created.currency,
      },
    };
  } catch (err) {
    const classified = classifyRazorpayError(err);
    return { ok: false, ...classified };
  }
}

export async function verifyRazorpayPaymentSignature(
  params: {
    orderId: string;
    paymentId: string;
    signature: string;
  },
  credentialsOverride?: Partial<RazorpayCredentials>
): Promise<VerifyRazorpaySignatureResult> {
  const { keySecret } = getRazorpayCredentials(credentialsOverride);
  if (!keySecret) {
    return {
      ok: false,
      statusCode: 500,
      error: 'Razorpay secret is not configured. Set RAZORPAY_KEY_SECRET.',
    };
  }

  const expectedSignature = await hmacSha256Hex(
    keySecret,
    `${params.orderId}|${params.paymentId}`
  );
  const verified = constantTimeEqual(
    expectedSignature,
    params.signature.trim().toLowerCase()
  );

  return { ok: true, verified };
}

export async function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): Promise<
  | { ok: true; verified: boolean }
  | { ok: false; statusCode: 503; error: string }
> {
  const secret =
    params.webhookSecret?.trim() ||
    process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ||
    '';
  if (!secret) {
    return {
      ok: false,
      statusCode: 503,
      error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.',
    };
  }

  const provided = params.signature.trim().toLowerCase();
  if (!provided) {
    return { ok: true, verified: false };
  }

  const expected = await hmacSha256Hex(secret, params.rawBody);
  return { ok: true, verified: constantTimeEqual(expected, provided) };
}

export async function fetchRazorpayOrderPaymentStatus(
  razorpayOrderId: string,
  credentialsOverride?: Partial<RazorpayCredentials>
): Promise<RazorpayOrderStatusResult> {
  const { keyId, keySecret } = getRazorpayCredentials(credentialsOverride);
  if (!keyId || !keySecret) {
    return {
      state: 'ERROR',
      error: 'Razorpay credentials are not configured.',
    };
  }

  try {
    let items: Array<{
      id?: string;
      status?: string;
      amount?: string | number;
      method?: string;
      error_description?: string | null;
    }> = [];
    let raw: unknown;

    if (isCloudflareWorkersRuntime()) {
      const authToken = utf8ToBase64(`${keyId}:${keySecret}`);
      const res = await fetch(
        `${RAZORPAY_ORDERS_URL}/${encodeURIComponent(razorpayOrderId)}/payments`,
        {
          method: 'GET',
          headers: {
            Authorization: `Basic ${authToken}`,
          },
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        items?: typeof items;
        error?: { code?: string; description?: string };
      };
      if (!res.ok) {
        const classified = classifyRazorpayError({
          statusCode: res.status,
          error: data.error,
        });
        return { state: 'ERROR', raw: data, error: classified.error };
      }
      raw = data;
      items = Array.isArray(data.items) ? data.items : [];
    } else {
      const { default: Razorpay } = await import('razorpay');
      const client = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const fetched = await client.orders.fetchPayments(razorpayOrderId);
      raw = fetched;
      items = Array.isArray(fetched?.items) ? fetched.items : [];
    }

    const paid = items.find(
      (p) => p.status === 'captured' || p.status === 'authorized'
    );
    if (paid) {
      return {
        state: 'COMPLETED',
        razorpayPaymentId: paid.id || null,
        paymentMode: paid.method
          ? `RAZORPAY_${paid.method.toUpperCase()}`
          : 'RAZORPAY',
        amountPaise:
          typeof paid.amount === 'number' ? paid.amount : Number(paid.amount),
        raw,
      };
    }

    if (items.length > 0 && items.every((p) => p.status === 'failed')) {
      const last = items[items.length - 1];
      return {
        state: 'FAILED',
        razorpayPaymentId: last?.id || null,
        paymentMode: last?.method
          ? `RAZORPAY_${last.method.toUpperCase()}`
          : 'RAZORPAY',
        raw,
        error: last?.error_description || 'Payment failed at Razorpay.',
      };
    }

    return { state: 'PENDING', raw };
  } catch (err) {
    const classified = classifyRazorpayError(err);
    return { state: 'ERROR', error: classified.error };
  }
}

export async function testRazorpayConnection(
  credentialsOverride?: Partial<RazorpayCredentials>
): Promise<{ ok: boolean; env: RazorpayEnv; error?: string }> {
  const { keyId, keySecret } = getRazorpayCredentials(credentialsOverride);
  const env = inferRazorpayEnv(keyId);
  if (!keyId || !keySecret) {
    return {
      ok: false,
      env,
      error:
        'Razorpay Key ID and Key Secret are required. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    };
  }

  try {
    if (isCloudflareWorkersRuntime()) {
      const authToken = utf8ToBase64(`${keyId}:${keySecret}`);
      const res = await fetch(`${RAZORPAY_ORDERS_URL}?count=1`, {
        method: 'GET',
        headers: { Authorization: `Basic ${authToken}` },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: { code?: string; description?: string };
        };
        const classified = classifyRazorpayError({
          statusCode: res.status,
          error: data.error,
        });
        return { ok: false, env, error: classified.error };
      }
      return { ok: true, env };
    }

    const { default: Razorpay } = await import('razorpay');
    const client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    await client.orders.all({ count: 1 });
    return { ok: true, env };
  } catch (err) {
    const classified = classifyRazorpayError(err);
    return { ok: false, env, error: classified.error };
  }
}

export interface RazorpayRefundRecord {
  id: string;
  paymentId: string;
  amountPaise: number;
  status: 'pending' | 'processed' | 'failed';
  speedProcessed?: string | null;
  rrn?: string | null;
  notes?: Record<string, string | number>;
  createdAtUnix?: number;
}

export type IssueRazorpayRefundResult =
  | { ok: true; refund: RazorpayRefundRecord }
  | { ok: false; statusCode: 400 | 401 | 500; error: string };

export type FetchRazorpayRefundsResult =
  | { ok: true; items: RazorpayRefundRecord[] }
  | { ok: false; statusCode: 401 | 500; error: string };

function normalizeRazorpayRefundStatus(
  raw: unknown
): 'pending' | 'processed' | 'failed' {
  if (raw === 'processed' || raw === 'failed' || raw === 'pending') {
    return raw;
  }
  return 'pending';
}

function mapRawRazorpayRefund(
  raw: {
    id?: string;
    payment_id?: string;
    amount?: number | string;
    status?: string;
    speed_processed?: string;
    acquirer_data?: Record<string, unknown>;
    notes?: Record<string, string | number | null | undefined>;
    created_at?: number;
  },
  fallbackPaymentId: string
): RazorpayRefundRecord | null {
  if (!raw.id || typeof raw.id !== 'string') return null;
  const amountNum =
    typeof raw.amount === 'number' ? raw.amount : Number(raw.amount);
  const rrn =
    raw.acquirer_data && typeof raw.acquirer_data.rrn === 'string'
      ? raw.acquirer_data.rrn
      : raw.acquirer_data && typeof raw.acquirer_data.arn === 'string'
        ? raw.acquirer_data.arn
        : null;
  return {
    id: raw.id,
    paymentId:
      typeof raw.payment_id === 'string' && raw.payment_id
        ? raw.payment_id
        : fallbackPaymentId,
    amountPaise: Number.isFinite(amountNum) ? Math.round(amountNum) : 0,
    status: normalizeRazorpayRefundStatus(raw.status),
    speedProcessed:
      typeof raw.speed_processed === 'string' ? raw.speed_processed : null,
    rrn,
    notes: sanitizeNotes(raw.notes),
    createdAtUnix:
      typeof raw.created_at === 'number' ? raw.created_at : undefined,
  };
}

export async function issueRazorpayRefund(
  input: {
    paymentId: string;
    amountPaise?: number;
    speed?: 'normal' | 'optimum';
    receipt?: string;
    notes?: Record<string, string | number>;
  },
  credentialsOverride?: Partial<RazorpayCredentials>
): Promise<IssueRazorpayRefundResult> {
  const paymentId = input.paymentId.trim();
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid Razorpay payment ID format.',
    };
  }

  if (input.amountPaise !== undefined) {
    if (
      !Number.isFinite(input.amountPaise) ||
      !Number.isInteger(input.amountPaise) ||
      input.amountPaise < MIN_RAZORPAY_AMOUNT_PAISE
    ) {
      return {
        ok: false,
        statusCode: 400,
        error: `Refund amount must be an integer >= ${MIN_RAZORPAY_AMOUNT_PAISE} paise (₹1).`,
      };
    }
  }

  const { keyId, keySecret } = getRazorpayCredentials(credentialsOverride);
  if (!keyId || !keySecret) {
    return {
      ok: false,
      statusCode: 401,
      error:
        'Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    };
  }

  const payload: {
    amount?: number;
    speed?: 'normal' | 'optimum';
    receipt?: string;
    notes?: Record<string, string | number>;
  } = {};
  if (input.amountPaise !== undefined) payload.amount = input.amountPaise;
  if (input.speed === 'normal' || input.speed === 'optimum') {
    payload.speed = input.speed;
  }
  if (input.receipt) {
    payload.receipt = input.receipt
      .trim()
      .slice(0, MAX_RAZORPAY_RECEIPT_LENGTH);
  }
  const cleanNotes = sanitizeNotes(input.notes);
  if (cleanNotes) payload.notes = cleanNotes;

  try {
    if (isCloudflareWorkersRuntime()) {
      const authToken = utf8ToBase64(`${keyId}:${keySecret}`);
      const res = await fetch(
        `${RAZORPAY_PAYMENTS_URL}/${encodeURIComponent(paymentId)}/refund`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${authToken}`,
          },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        payment_id?: string;
        amount?: number | string;
        status?: string;
        speed_processed?: string;
        acquirer_data?: Record<string, unknown>;
        notes?: Record<string, string | number | null | undefined>;
        created_at?: number;
        error?: { code?: string; description?: string };
      };
      if (!res.ok || !data.id) {
        const classified = classifyRazorpayError({
          statusCode: res.status,
          error: data.error,
        });
        return { ok: false, ...classified };
      }
      const mapped = mapRawRazorpayRefund(data, paymentId);
      if (!mapped) {
        return {
          ok: false,
          statusCode: 500,
          error: 'Razorpay returned an unexpected refund response.',
        };
      }
      return { ok: true, refund: mapped };
    }

    const { default: Razorpay } = await import('razorpay');
    const client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const created = await client.payments.refund(paymentId, payload);
    const mapped = mapRawRazorpayRefund(created, paymentId);
    if (!mapped) {
      return {
        ok: false,
        statusCode: 500,
        error: 'Razorpay returned an unexpected refund response.',
      };
    }
    return { ok: true, refund: mapped };
  } catch (err) {
    const classified = classifyRazorpayError(err);
    return { ok: false, ...classified };
  }
}

export async function fetchRazorpayPaymentRefunds(
  paymentId: string,
  credentialsOverride?: Partial<RazorpayCredentials>
): Promise<FetchRazorpayRefundsResult> {
  const cleanId = paymentId.trim();
  if (!/^pay_[A-Za-z0-9]+$/.test(cleanId)) {
    return {
      ok: false,
      statusCode: 500,
      error: 'Invalid Razorpay payment ID format.',
    };
  }

  const { keyId, keySecret } = getRazorpayCredentials(credentialsOverride);
  if (!keyId || !keySecret) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Razorpay credentials are not configured.',
    };
  }

  try {
    let rawItems: Array<{
      id?: string;
      payment_id?: string;
      amount?: number | string;
      status?: string;
      speed_processed?: string;
      acquirer_data?: Record<string, unknown>;
      notes?: Record<string, string | number | null | undefined>;
      created_at?: number;
    }> = [];

    if (isCloudflareWorkersRuntime()) {
      const authToken = utf8ToBase64(`${keyId}:${keySecret}`);
      const res = await fetch(
        `${RAZORPAY_PAYMENTS_URL}/${encodeURIComponent(cleanId)}/refunds?count=100`,
        {
          method: 'GET',
          headers: { Authorization: `Basic ${authToken}` },
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        items?: typeof rawItems;
        error?: { code?: string; description?: string };
      };
      if (!res.ok) {
        const classified = classifyRazorpayError({
          statusCode: res.status,
          error: data.error,
        });
        return { ok: false, ...classified };
      }
      rawItems = Array.isArray(data.items) ? data.items : [];
    } else {
      const { default: Razorpay } = await import('razorpay');
      const client = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const fetched = await client.payments.fetchMultipleRefund(cleanId, {
        count: 100,
      });
      rawItems = Array.isArray(fetched?.items) ? fetched.items : [];
    }

    const items = rawItems
      .map((item) => mapRawRazorpayRefund(item, cleanId))
      .filter((item): item is RazorpayRefundRecord => item !== null);
    return { ok: true, items };
  } catch (err) {
    const classified = classifyRazorpayError(err);
    return { ok: false, ...classified };
  }
}
