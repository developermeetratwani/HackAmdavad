'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import {
  RazorpayCheckoutStatus,
  RazorpayVerifiedResult,
  startRazorpayCheckout,
} from '@/components/registration/razorpay-checkout-button';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';
import { TICKET_PRICE_INR } from '@/types/registration';

export function CheckoutClient() {
  const formRef = useRef<HTMLFormElement | null>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const [amountInrInput, setAmountInrInput] = useState(
    String(TICKET_PRICE_INR)
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState(`${EVENT_CONFIG.name} Ticket`);

  const [status, setStatus] = useState<RazorpayCheckoutStatus>('idle');
  const [amountError, setAmountError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verifiedPayment, setVerifiedPayment] =
    useState<RazorpayVerifiedResult | null>(null);

  const parsedInr = Number(amountInrInput.trim());
  const computedPaise =
    amountInrInput.trim() !== '' && Number.isFinite(parsedInr)
      ? Math.round(parsedInr * 100)
      : NaN;
  const isBusy =
    status === 'loading_order' ||
    status === 'awaiting_payment' ||
    status === 'verifying';

  const displayAmount =
    Number.isInteger(computedPaise) && computedPaise >= 100
      ? `₹${(computedPaise / 100).toFixed(computedPaise % 100 === 0 ? 0 : 2)}`
      : `₹${TICKET_PRICE_INR}`;

  const validateAmount = (): number | null => {
    if (
      !Number.isFinite(parsedInr) ||
      !Number.isInteger(computedPaise) ||
      computedPaise < 100
    ) {
      setAmountError('Enter an amount of at least ₹1 (100 paise).');
      return null;
    }
    setAmountError(null);
    return computedPaise;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setVerifiedPayment(null);

    const amountPaise = validateAmount();
    if (amountPaise === null) {
      amountInputRef.current?.focus();
      return;
    }

    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.reportValidity();
      const firstInvalid =
        formRef.current.querySelector<HTMLElement>(':invalid');
      firstInvalid?.focus();
      return;
    }

    await startRazorpayCheckout({
      amountPaise,
      currency: 'INR',
      description: description.trim() || `${EVENT_CONFIG.name} Payment`,
      prefill: {
        name: name.trim() || undefined,
        email: email.trim() || undefined,
        contact: phone.trim() || undefined,
      },
      onStatusChange: setStatus,
      onSuccess: (result) => {
        setVerifiedPayment(result);
        setErrorMessage(null);
      },
      onCancel: () => {
        setErrorMessage(null);
      },
      onError: (message) => {
        setErrorMessage(message);
      },
    });
  };

  const isLiveMode = (
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || ''
  ).startsWith('rzp_live_');
  const buttonLabel =
    status === 'loading_order'
      ? 'Creating Razorpay Order...'
      : status === 'awaiting_payment'
        ? 'Complete Payment in Modal...'
        : status === 'verifying'
          ? 'Verifying Signature...'
          : `Pay ${displayAmount} via Razorpay`;

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8 relative overflow-hidden">
      <div
        className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 opacity-15"
        aria-hidden="true"
      >
        <SidiSaiyyedJali
          className="w-[540px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
          animate={false}
        />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] transition-colors"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to {EVENT_CONFIG.name}</span>
          </Link>
          <Link
            href="/register"
            className="text-sm font-semibold text-ink-accent hover:underline"
          >
            Team Registration →
          </Link>
        </div>

        <div className="text-center mb-8">
          <AmdavadLogo
            className="h-14 w-auto object-contain mx-auto mb-3"
            width={200}
            height={68}
          />
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-tint text-ink-accent border border-[#F97316]/35 text-xs font-bold uppercase tracking-widest mb-3">
            <ShieldCheck
              className="size-3.5 text-[#F97316]"
              aria-hidden="true"
            />
            Razorpay Standard Checkout ({isLiveMode ? 'Live Mode' : 'Test Mode'}
            )
          </span>
          <h1
            id="checkout-heading"
            className="font-sketch-block text-3xl sm:text-5xl text-ink-primary mb-2"
          >
            Secure <span className="text-[#F97316]">Checkout</span>
          </h1>
          <p className="font-averta-std text-sm sm:text-base text-ink-secondary max-w-xl mx-auto">
            Create an order on the server, pay via UPI, Card, NetBanking, or
            Wallet in the Razorpay modal, and verify the HMAC-SHA256 signature
            before marking paid.
          </p>
        </div>

        <section
          aria-labelledby="checkout-heading"
          className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-9 shadow-[0_20px_50px_-18px_rgba(249,115,22,0.22)] space-y-6"
        >
          <GujaratiPattern className="w-full h-4 opacity-75" />

          <form
            ref={formRef}
            onSubmit={handleSubmit}
            method="POST"
            aria-labelledby="checkout-heading"
            noValidate
            className="space-y-5"
          >
            <div>
              <label
                htmlFor="checkout-amount"
                className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
              >
                Amount (INR){' '}
                <span aria-hidden="true" className="text-[#F97316]">
                  *
                </span>
              </label>
              <p
                id="checkout-amount-hint"
                className="text-xs text-ink-muted mb-1.5"
              >
                Minimum ₹1 (converted to paise on submit; 100 paise = ₹1).
              </p>
              <div className="relative">
                <IndianRupee
                  className="size-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={amountInputRef}
                  id="checkout-amount"
                  name="amount"
                  type="text"
                  inputMode="decimal"
                  required
                  value={amountInrInput}
                  onChange={(e) => {
                    setAmountInrInput(e.target.value);
                    if (amountError) setAmountError(null);
                  }}
                  onBlur={validateAmount}
                  aria-invalid={amountError ? 'true' : undefined}
                  aria-describedby={
                    amountError
                      ? 'checkout-amount-hint checkout-amount-error'
                      : 'checkout-amount-hint'
                  }
                  placeholder="99"
                  enterKeyHint="next"
                  className="w-full pl-9 pr-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-[#F97316] focus-visible:outline-offset-2 focus:border-[#F97316]"
                />
              </div>
              {amountError && (
                <p
                  id="checkout-amount-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-red-700 dark:text-red-300"
                >
                  {amountError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-description"
                className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
              >
                Payment Description
              </label>
              <input
                id="checkout-description"
                name="description"
                type="text"
                maxLength={120}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                enterKeyHint="next"
                className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-[#F97316] focus-visible:outline-offset-2 focus:border-[#F97316]"
              />
            </div>

            <fieldset className="space-y-4 pt-2 border-t border-border-subtle">
              <legend className="text-xs font-bold uppercase tracking-wider text-ink-muted pr-2">
                Optional Prefill Details
              </legend>

              <div>
                <label
                  htmlFor="checkout-name"
                  className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
                >
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Patel"
                  enterKeyHint="next"
                  className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-[#F97316] focus-visible:outline-offset-2 focus:border-[#F97316]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="checkout-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    enterKeyHint="next"
                    className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-[#F97316] focus-visible:outline-offset-2 focus:border-[#F97316]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
                  >
                    Phone Number
                  </label>
                  <input
                    id="checkout-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    enterKeyHint="done"
                    className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-[#F97316] focus-visible:outline-offset-2 focus:border-[#F97316]"
                  />
                </div>
              </div>
            </fieldset>

            {verifiedPayment && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl bg-green-50 dark:bg-green-950/50 border-2 border-[#16A34A] p-4 space-y-2 text-sm text-green-900 dark:text-green-200"
              >
                <p className="font-extrabold flex items-center gap-2">
                  <CheckCircle2
                    className="size-5 text-[#16A34A] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Payment Verified Successfully</span>
                </p>
                <p className="font-mono text-xs break-all">
                  Order ID: {verifiedPayment.order_id}
                </p>
                <p className="font-mono text-xs break-all">
                  Payment ID: {verifiedPayment.payment_id}
                </p>
                <p className="text-xs font-semibold">
                  Amount:{' '}
                  {(verifiedPayment.amount / 100).toFixed(
                    verifiedPayment.amount % 100 === 0 ? 0 : 2
                  )}{' '}
                  {verifiedPayment.currency}
                </p>
              </div>
            )}

            {status === 'cancelled' && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/70 text-amber-900 dark:text-amber-200 px-4 py-3 text-sm font-semibold flex items-start gap-2"
              >
                <AlertCircle
                  className="size-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Payment modal was closed before completing checkout. No charge
                  was recorded — click Pay to retry.
                </span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                aria-live="assertive"
                className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold flex items-start gap-2"
              >
                <XCircle
                  className="size-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-ink-muted flex items-center gap-1.5">
                <ShieldCheck
                  className="size-4 text-[#16A34A] shrink-0"
                  aria-hidden="true"
                />
                <span>HMAC-SHA256 signature verified on server</span>
              </p>

              <Button
                type="submit"
                variant="primary"
                disabled={isBusy}
                className="w-full sm:w-auto py-3.5 px-8 min-h-[48px] flex items-center justify-center gap-2.5 text-base font-extrabold"
              >
                <CreditCard className="size-5 shrink-0" aria-hidden="true" />
                <span>{buttonLabel}</span>
              </Button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
