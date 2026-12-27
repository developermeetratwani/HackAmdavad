import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EVENT_CONFIG } from '@/config/event';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Cancellation & Refund Policy',
  description:
    'Official cancellation, duplicate payment, and Razorpay refund policy for Amdavad Hacks 2027 registration tickets.',
  path: '/refund-policy',
});

export default function RefundPolicyPage() {
  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <article className="max-w-3xl mx-auto rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-10 shadow-sm space-y-6 text-ink-secondary text-sm sm:text-[15px] leading-relaxed">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316]"
        >
          <ArrowLeft className="size-4" />
          <span>Back to {EVENT_CONFIG.name}</span>
        </Link>

        <header className="border-b border-border-subtle pb-5 space-y-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-widest">
            Payments &amp; Refunds
          </span>
          <h1 className="font-sketch-block text-3xl sm:text-4xl text-ink-primary">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="text-xs text-ink-muted">
            Effective Date: 26 December 2026 • Processed via Razorpay
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            1. Duplicate or Failed Payments
          </h2>
          <p>
            If your bank/UPI account was debited twice for the same registration
            or debited without a ticket being issued, please email{' '}
            <a
              href="mailto:team@amdavadhacks.com"
              className="text-ink-accent font-semibold underline"
            >
              team@amdavadhacks.com
            </a>{' '}
            with your Team Code and Razorpay Payment ID. Verified duplicate or
            unfulfilled charges are refunded in full.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            2. Participant Cancellations
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Online Qualifier Fee (₹99/person):</strong> Non-refundable
              once Round 1 submission windows open or once a ticket is checked
              in / used. Before Round 1 starts, refund requests are reviewed
              case-by-case by the organizing team.
            </li>
            <li>
              <strong>Event Postponement by Organizers:</strong> If Amdavad
              Hacks 2027 is postponed to a later date, your confirmed ticket
              automatically transfers to the rescheduled dates. Participants
              unable to attend the new dates may request a full refund within 14
              days of the reschedule announcement.
            </li>
            <li>
              <strong>Event Cancellation by Organizers:</strong> If Amdavad
              Hacks 2027 is permanently cancelled by the organizers, affected
              paid participants will receive a full refund of the ticket fee
              collected via Razorpay.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            3. Refund Processing Timeline
          </h2>
          <p>
            Approved refunds are initiated directly through{' '}
            <strong>Razorpay</strong> back to the original payment method (UPI,
            card, or bank account). Once initiated, refunds typically settle
            within <strong>5–7 business days</strong> depending on your bank or
            payment provider. Once a full refund is processed, the associated QR
            E-Ticket is automatically marked refunded and deactivated.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            4. Request a Refund
          </h2>
          <p>
            Send your request with your registered email, Team Code, and
            Razorpay Payment ID to{' '}
            <a
              href="mailto:team@amdavadhacks.com"
              className="text-ink-accent font-semibold underline"
            >
              team@amdavadhacks.com
            </a>{' '}
            or reach {EVENT_CONFIG.contact.primaryName} at{' '}
            <a
              href={EVENT_CONFIG.contact.phoneHref}
              className="text-ink-accent underline"
            >
              {EVENT_CONFIG.contact.phone}
            </a>
            .
          </p>
        </section>

        <div className="pt-4 border-t border-border-subtle flex flex-wrap gap-4 text-xs font-bold">
          <Link href="/privacy" className="text-ink-accent hover:underline">
            Privacy Policy →
          </Link>
          <Link href="/terms" className="text-ink-accent hover:underline">
            Terms &amp; Conditions →
          </Link>
          <Link
            href="/code-of-conduct"
            className="text-ink-accent hover:underline"
          >
            Code of Conduct →
          </Link>
        </div>
      </article>
    </main>
  );
}
