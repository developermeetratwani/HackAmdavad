'use client';

import React, { useState } from 'react';
import { CreditCard } from 'lucide-react';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';

export const RAZORPAY_CHECKOUT_SCRIPT_URL =
  'https://checkout.razorpay.com/v1/checkout.js';

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailurePayload {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

export interface RazorpayVerifiedResult {
  order_id: string;
  payment_id: string;
  amount: number;
  currency: string;
  merchantOrderId?: string;
  ticketId?: string | null;
  teamCode?: string | null;
  redirectUrl?: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  image?: string;
  order_id: string;
  callback_url?: string;
  redirect?: boolean;
  handler?: (response: RazorpaySuccessPayload) => void | Promise<void>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string | number>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
}

interface RazorpayInstance {
  open: () => void;
  close: () => void;
  on: (
    event: 'payment.failed',
    handler: (response: RazorpayFailurePayload) => void
  ) => void;
}

type RazorpayConstructor = new (
  options: RazorpayCheckoutOptions
) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let scriptLoadPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (typeof window.Razorpay === 'function') return Promise.resolve(true);

  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const settle = (ok: boolean) => {
      if (!ok) scriptLoadPromise = null;
      resolve(ok);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SCRIPT_URL}"]`
    );

    if (existing) {
      if (typeof window.Razorpay === 'function') {
        settle(true);
        return;
      }
      const timeoutId = window.setTimeout(() => {
        settle(typeof window.Razorpay === 'function');
      }, 8000);
      existing.addEventListener(
        'load',
        () => {
          window.clearTimeout(timeoutId);
          settle(typeof window.Razorpay === 'function');
        },
        { once: true }
      );
      existing.addEventListener(
        'error',
        () => {
          window.clearTimeout(timeoutId);
          settle(false);
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      settle(typeof window.Razorpay === 'function');
    };
    script.onerror = () => {
      script.remove();
      settle(false);
    };
    document.body.appendChild(script);
  });

  return scriptLoadPromise;
}

export type RazorpayCheckoutStatus =
  | 'idle'
  | 'loading_order'
  | 'awaiting_payment'
  | 'verifying'
  | 'success'
  | 'cancelled'
  | 'error';

export interface OpenRazorpayOrderModalParams {
  keyId?: string;
  orderId: string;
  merchantOrderId?: string;
  amountPaise: number;
  currency?: string;
  description?: string;
  redirectCallback?: boolean;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string | number>;
  onStatusChange?: (status: RazorpayCheckoutStatus) => void;
  onSuccess?: (result: RazorpayVerifiedResult) => void;
  onCancel?: () => void;
  onError?: (message: string) => void;
}

export async function openRazorpayOrderModal({
  keyId,
  orderId,
  merchantOrderId,
  amountPaise,
  currency = 'INR',
  description = `${EVENT_CONFIG.name} Registration Payment`,
  redirectCallback = false,
  prefill,
  notes,
  onStatusChange,
  onSuccess,
  onCancel,
  onError,
}: OpenRazorpayOrderModalParams): Promise<void> {
  const reportError = (message: string) => {
    onStatusChange?.('error');
    onError?.(message);
  };

  const publicKeyId =
    keyId?.trim() || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim();
  if (!publicKeyId) {
    reportError(
      'Razorpay Key ID is not configured. Set NEXT_PUBLIC_RAZORPAY_KEY_ID / RAZORPAY_KEY_ID and try again.'
    );
    return;
  }

  const scriptReady = await loadRazorpayCheckoutScript();
  if (!scriptReady || typeof window.Razorpay !== 'function') {
    reportError(
      'Unable to load Razorpay Checkout. Check your internet connection or content blocker and try again.'
    );
    return;
  }

  let handledTerminalEvent = false;
  const origin = window.location.origin;
  const useRedirect = Boolean(redirectCallback && merchantOrderId);

  const options: RazorpayCheckoutOptions = {
    key: publicKeyId,
    amount: amountPaise,
    currency,
    name: EVENT_CONFIG.name,
    description,
    image: `${origin}/amdavad-logo.png`,
    order_id: orderId,
    prefill: {
      ...(prefill?.name ? { name: prefill.name } : {}),
      ...(prefill?.email ? { email: prefill.email } : {}),
      ...(prefill?.contact ? { contact: prefill.contact } : {}),
    },
    ...(notes ? { notes } : {}),
    theme: {
      color: '#F97316',
    },
    modal: {
      ondismiss: () => {
        if (handledTerminalEvent) return;
        handledTerminalEvent = true;
        onStatusChange?.('cancelled');
        onCancel?.();
      },
    },
  };

  if (useRedirect && merchantOrderId) {
    // Full-page POST callback avoids stuck about:blank bank/3DS popups in strict browsers (e.g., Brave Shields)
    options.callback_url = `${origin}/api/payments/razorpay/callback?merchantOrderId=${encodeURIComponent(merchantOrderId)}`;
    options.redirect = true;
  } else {
    options.handler = async (paymentResponse: RazorpaySuccessPayload) => {
      handledTerminalEvent = true;
      onStatusChange?.('verifying');

      try {
        const verifyRes = await fetch('/api/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_payment_id: paymentResponse.razorpay_payment_id,
            razorpay_order_id: paymentResponse.razorpay_order_id,
            razorpay_signature: paymentResponse.razorpay_signature,
            ...(merchantOrderId ? { merchantOrderId } : {}),
          }),
        });
        const verifyData = (await verifyRes.json().catch(() => ({}))) as {
          verified?: boolean;
          order_id?: string;
          payment_id?: string;
          merchantOrderId?: string;
          ticketId?: string | null;
          teamCode?: string | null;
          redirectUrl?: string;
          error?: string;
        };

        if (!verifyRes.ok || !verifyData.verified) {
          reportError(
            verifyData.error ||
              'Payment verification failed. Please contact support with your payment ID.'
          );
          return;
        }

        onStatusChange?.('success');
        onSuccess?.({
          order_id: verifyData.order_id || paymentResponse.razorpay_order_id,
          payment_id:
            verifyData.payment_id || paymentResponse.razorpay_payment_id,
          amount: amountPaise,
          currency,
          merchantOrderId: verifyData.merchantOrderId || merchantOrderId,
          ticketId: verifyData.ticketId ?? null,
          teamCode: verifyData.teamCode ?? null,
          redirectUrl: verifyData.redirectUrl,
        });
      } catch {
        reportError(
          'Network error while verifying payment. Please do not pay again until you check your receipt.'
        );
      }
    };
  }

  const rzp = new window.Razorpay(options);

  rzp.on('payment.failed', (failure: RazorpayFailurePayload) => {
    handledTerminalEvent = true;
    const desc =
      failure?.error?.description ||
      failure?.error?.reason ||
      'Payment failed. Please try another payment method.';
    const code = failure?.error?.code ? ` (${failure.error.code})` : '';
    reportError(`${desc}${code}`);
  });

  onStatusChange?.('awaiting_payment');
  rzp.open();
}

export interface StartRazorpayCheckoutParams {
  amountPaise: number;
  currency?: string;
  receipt?: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string | number>;
  onStatusChange?: (status: RazorpayCheckoutStatus) => void;
  onSuccess?: (result: RazorpayVerifiedResult) => void;
  onCancel?: () => void;
  onError?: (message: string) => void;
}

export async function startRazorpayCheckout({
  amountPaise,
  currency = 'INR',
  receipt,
  description = `${EVENT_CONFIG.name} Registration Payment`,
  prefill,
  notes,
  onStatusChange,
  onSuccess,
  onCancel,
  onError,
}: StartRazorpayCheckoutParams): Promise<void> {
  const reportError = (message: string) => {
    onStatusChange?.('error');
    onError?.(message);
  };

  if (!Number.isInteger(amountPaise) || amountPaise < 100) {
    reportError('Minimum payment amount is ₹1 (100 paise).');
    return;
  }

  const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim();
  if (!publicKeyId) {
    reportError(
      'NEXT_PUBLIC_RAZORPAY_KEY_ID is not configured. Add it to .env and restart the server.'
    );
    return;
  }

  onStatusChange?.('loading_order');

  let order: {
    order_id?: string;
    amount?: number;
    currency?: string;
    error?: string;
  };
  try {
    const createRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
        ...(receipt ? { receipt } : {}),
        ...(notes ? { notes } : {}),
      }),
    });
    order = (await createRes.json().catch(() => ({}))) as typeof order;
    if (!createRes.ok || !order.order_id) {
      reportError(order.error || 'Could not create Razorpay order.');
      return;
    }
  } catch {
    reportError(
      'Network error while creating payment order. Please try again.'
    );
    return;
  }

  await openRazorpayOrderModal({
    keyId: publicKeyId,
    orderId: order.order_id,
    amountPaise: typeof order.amount === 'number' ? order.amount : amountPaise,
    currency: order.currency || currency,
    description,
    prefill,
    notes,
    onStatusChange,
    onSuccess,
    onCancel,
    onError,
  });
}

export interface RazorpayCheckoutButtonProps {
  amountPaise: number;
  currency?: string;
  receipt?: string;
  description?: string;
  label?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string | number>;
  disabled?: boolean;
  className?: string;
  onSuccess?: (result: RazorpayVerifiedResult) => void;
  onCancel?: () => void;
  onError?: (message: string) => void;
}

export function RazorpayCheckoutButton({
  amountPaise,
  currency = 'INR',
  receipt,
  description,
  label,
  prefill,
  notes,
  disabled = false,
  className,
  onSuccess,
  onCancel,
  onError,
}: RazorpayCheckoutButtonProps) {
  const [status, setStatus] = useState<RazorpayCheckoutStatus>('idle');
  const [feedback, setFeedback] = useState<{
    kind: 'error' | 'cancelled' | 'success';
    message: string;
  } | null>(null);

  const isBusy =
    status === 'loading_order' ||
    status === 'awaiting_payment' ||
    status === 'verifying';

  const amountLabel =
    currency.toUpperCase() === 'INR'
      ? `₹${(amountPaise / 100).toFixed(amountPaise % 100 === 0 ? 0 : 2)}`
      : `${(amountPaise / 100).toFixed(2)} ${currency.toUpperCase()}`;

  const buttonText =
    status === 'loading_order'
      ? 'Creating order...'
      : status === 'awaiting_payment'
        ? 'Waiting for Razorpay...'
        : status === 'verifying'
          ? 'Verifying payment...'
          : label || `Pay ${amountLabel} via Razorpay`;

  const handleClick = async () => {
    setFeedback(null);
    await startRazorpayCheckout({
      amountPaise,
      currency,
      receipt,
      description,
      prefill,
      notes,
      onStatusChange: setStatus,
      onSuccess: (result) => {
        setFeedback({
          kind: 'success',
          message: `Payment verified (ID: ${result.payment_id}).`,
        });
        onSuccess?.(result);
      },
      onCancel: () => {
        setFeedback({
          kind: 'cancelled',
          message: 'Payment cancelled. You can try again anytime.',
        });
        onCancel?.();
      },
      onError: (message) => {
        setFeedback({ kind: 'error', message });
        onError?.(message);
      },
    });
  };

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="primary"
        disabled={disabled || isBusy}
        onClick={handleClick}
        className={
          className ||
          'py-3.5 px-8 flex items-center justify-center gap-2.5 text-base font-extrabold min-h-[48px]'
        }
      >
        <CreditCard className="size-5 shrink-0" aria-hidden="true" />
        <span>{buttonText}</span>
      </Button>

      {feedback && (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          aria-live={feedback.kind === 'error' ? 'assertive' : 'polite'}
          className={
            feedback.kind === 'success'
              ? 'rounded-xl bg-green-50 dark:bg-green-950/50 border border-green-300 dark:border-green-700/70 text-green-800 dark:text-green-200 px-4 py-3 text-sm font-semibold'
              : feedback.kind === 'cancelled'
                ? 'rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/70 text-amber-900 dark:text-amber-200 px-4 py-3 text-sm font-semibold'
                : 'rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold'
          }
        >
          {feedback.message}
        </div>
      )}
    </div>
  );
}
