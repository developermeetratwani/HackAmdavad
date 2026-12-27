import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EVENT_CONFIG } from '@/config/event';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Privacy Policy & DPDP Notice',
  description:
    'How Amdavad Hacks 2027 collects, uses, protects, and deletes personal data under India’s Digital Personal Data Protection (DPDP) Act, 2023 and IT Rules.',
  path: '/privacy',
});

export default function PrivacyPolicyPage() {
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
            DPDP Act, 2023 Notice
          </span>
          <h1 className="font-sketch-block text-3xl sm:text-4xl text-ink-primary">
            Privacy Policy
          </h1>
          <p className="text-xs text-ink-muted">
            Effective Date: 26 December 2026 • Data Fiduciary: Amdavad Hacks
            2027 Organizing Team (Ahmedabad, Gujarat, India)
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            1. What Personal Data We Collect
          </h2>
          <p>
            Depending on how you use <strong>amdavadhacks.com</strong>, we
            collect only the information necessary to run the hackathon safely
            and communicate official updates:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Account &amp; Login:</strong> Name, verified email
              address, optional phone/organization, hashed password
              (PBKDF2-SHA256) or OAuth identity claim (Google / GitHub).
            </li>
            <li>
              <strong>Registration &amp; Tickets:</strong> Full name, email,
              10-digit mobile/WhatsApp number, institution/company, city/state,
              graduation year or role, optional LinkedIn/GitHub/portfolio URL,
              T-shirt size, and dietary preference.
            </li>
            <li>
              <strong>Payments:</strong> Payment order IDs, payment IDs, refund
              IDs, and transaction statuses from Razorpay. We{' '}
              <strong>never</strong> see, collect, or store your card number,
              CVV, UPI PIN, or bank password.
            </li>
            <li>
              <strong>Volunteer &amp; Sponsor Enquiries:</strong> Contact name,
              email, phone, organization, preferred role/tier, and message.
            </li>
            <li>
              <strong>Security &amp; Session Data:</strong> Short-lived signed
              session JWT and hashed refresh token stored in{' '}
              <code>HttpOnly</code>, <code>Secure</code> cookies, plus IP-based
              rate-limit counters to prevent abuse.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            2. Purpose &amp; Lawful Basis
          </h2>
          <p>
            We process personal data solely on your free, informed consent and
            to perform event registration services under India’s{' '}
            <strong>Digital Personal Data Protection (DPDP) Act, 2023</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Creating your account, team roster, and QR E-Ticket.</li>
            <li>Processing fees, issuing receipts, and handling refunds.</li>
            <li>Sending OTP verification codes, tickets, and event alerts.</li>
            <li>Verifying onsite check-in and hackathon eligibility.</li>
            <li>Preventing fraud, bots, and unauthorized access.</li>
          </ul>
          <p>
            We <strong>do not sell</strong> or rent your personal data to data
            brokers or advertisers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            3. Participants Aged 14 to 17 (Minors)
          </h2>
          <p>
            Amdavad Hacks welcomes school and college builders aged 14+. Under
            Section 9 of the DPDP Act, 2023, if you are{' '}
            <strong>under 18 years of age</strong>, you must obtain verifiable
            consent from your parent or legal guardian before submitting
            personal data, creating an account, or paying a registration fee. We
            do not run behavioral tracking or targeted advertising directed at
            minors.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            4. Cookies &amp; Optional Analytics
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Essential Cookies (Always On):</strong>{' '}
              <code>ah27_access_jwt</code>, <code>ah27_refresh_token</code>,{' '}
              <code>ah27_leader_session</code>, <code>ah27_ticket_session</code>
              , <code>ah27_volunteer_session</code>, and{' '}
              <code>ah27_cookie_consent</code> — strictly required for login,
              team dashboard security, checkout integrity, and remembering your
              cookie preference.
            </li>
            <li>
              <strong>Optional Analytics (Consent Required):</strong> Google
              Analytics and Firebase Analytics load <strong>only</strong> if you
              click <em>Accept All</em> in the cookie banner. You can withdraw
              consent anytime via <strong>Cookie Preferences</strong> in the
              footer.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            5. Third-Party Service Providers (Data Processors)
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Cloudflare Workers:</strong> Hosting, CDN, TLS, and DDoS
              protection.
            </li>
            <li>
              <strong>MongoDB Atlas:</strong> Encrypted database storage for
              accounts, teams, tickets, and logs.
            </li>
            <li>
              <strong>Razorpay:</strong> PCI-DSS compliant payment and refund
              processing.
            </li>
            <li>
              <strong>Resend:</strong> Transactional OTP, E-Ticket, and event
              emails.
            </li>
            <li>
              <strong>Google / Firebase &amp; GitHub:</strong> Optional OAuth
              sign-in verification and (only if consented) aggregate analytics.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            6. Retention &amp; Security Measures
          </h2>
          <p>
            Passwords are salted PBKDF2-SHA256 hashes; secrets are AES-GCM
            encrypted; sessions use short-lived HS256 JWTs paired with rotated,
            SHA-256 hashed refresh tokens stored server-side with automatic TTL
            expiry; all traffic enforces HTTPS/HSTS and strict{' '}
            <code>HttpOnly</code> cookie controls. Registration and payment
            records are retained for up to 12 months after the event (or longer
            where required by Indian tax/accounting law).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            7. Your Rights &amp; Grievance Redressal
          </h2>
          <p>
            Under the DPDP Act, 2023, you have the right to request access to a
            summary of your data, correction/updating, erasure (unless retention
            is legally required), withdrawal of consent, and grievance
            redressal. Contact our Grievance Officer:
          </p>
          <div className="rounded-2xl border border-border-subtle bg-surface-page p-4 space-y-1 text-ink-primary">
            <p className="font-bold">Grievance Officer — Amdavad Hacks 2027</p>
            <p>
              Email:{' '}
              <a
                href="mailto:team@amdavadhacks.com"
                className="text-ink-accent font-semibold underline"
              >
                team@amdavadhacks.com
              </a>
            </p>
            <p>
              Contact: {EVENT_CONFIG.contact.primaryName} (
              <a
                href={EVENT_CONFIG.contact.phoneHref}
                className="text-ink-accent underline"
              >
                {EVENT_CONFIG.contact.phone}
              </a>
              )
            </p>
            <p className="text-xs text-ink-muted">
              We aim to acknowledge requests within 72 hours and resolve them
              within 30 days.
            </p>
          </div>
        </section>

        <div className="pt-4 border-t border-border-subtle flex flex-wrap gap-4 text-xs font-bold">
          <Link href="/terms" className="text-ink-accent hover:underline">
            Terms &amp; Conditions →
          </Link>
          <Link
            href="/refund-policy"
            className="text-ink-accent hover:underline"
          >
            Refund Policy →
          </Link>
        </div>
      </article>
    </main>
  );
}
