import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EVENT_CONFIG } from '@/config/event';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Terms & Conditions',
  description:
    'Participant terms, eligibility, code of conduct, intellectual property rules, and liability terms for Amdavad Hacks 2027.',
  path: '/terms',
});

export default function TermsPage() {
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
            Event Terms
          </span>
          <h1 className="font-sketch-block text-3xl sm:text-4xl text-ink-primary">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs text-ink-muted">
            Effective Date: 26 December 2026 • {EVENT_CONFIG.name} (Independent
            Student-Led Hackathon, Ahmedabad, Gujarat, India)
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            1. Eligibility &amp; Minor Consent
          </h2>
          <p>
            Participation is open to school students, college students, and
            builders aged <strong>14 years and above</strong>. Teams may consist
            of 1 to 4 participants. Anyone under 18 years of age confirms they
            have obtained consent from a parent or legal guardian to register,
            participate, and (where shortlisted) attend the onsite finale in
            Ahmedabad.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            2. Registration, Fees &amp; Format
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Round 1 (Online Qualifier):</strong> ₹99 per participant
              via Razorpay secures your verified QR E-Ticket and team slot.
            </li>
            <li>
              <strong>Round 2 (Onsite Grand Finale):</strong> Shortlisted
              finalist teams will be notified of the exact finale venue, dates,
              and fees (to be declared later).
            </li>
            <li>
              Providing inaccurate identity details, duplicate accounts, or
              forged payment/ticket proofs may result in disqualification
              without refund.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            3. Code of Conduct &amp; Originality
          </h2>
          <p>
            Amdavad Hacks maintains a respectful, harassment-free environment.
            Harassment, discrimination, plagiarism, submitting pre-built private
            projects as new hackathon work, or attempting unauthorized security
            testing against our platform or other teams is strictly prohibited
            and may result in immediate removal. Read the full{' '}
            <Link
              href="/code-of-conduct"
              className="text-ink-accent font-semibold underline"
            >
              Code of Conduct
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            4. Intellectual Property
          </h2>
          <p>
            Teams retain <strong>full ownership</strong> of the code, designs,
            and intellectual property they create during Amdavad Hacks 2027. By
            submitting a project, you grant organizers a non-exclusive license
            to showcase your project name, demo screenshots/video, and team
            names for judging, event recap, and promotional highlights.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            5. Schedule, Prizes &amp; Changes
          </h2>
          <p>
            Organizers reserve the right to update tentative timelines, tracks,
            mentors, venue details, or prize breakdowns (announced officially
            before judging) due to operational needs, sponsor availability, or
            force majeure. Specific prize tiers and distribution terms are
            governed by official winner announcements.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            6. Limitation of Liability &amp; Governing Law
          </h2>
          <p>
            Participation is at your own discretion; organizers are not liable
            for indirect losses, third-party outages, or personal belongings at
            the venue. These terms are governed by the laws of{' '}
            <strong>India</strong>, with exclusive jurisdiction in the courts of{' '}
            <strong>Ahmedabad, Gujarat</strong>.
          </p>
        </section>

        <div className="pt-4 border-t border-border-subtle flex flex-wrap gap-4 text-xs font-bold">
          <Link href="/privacy" className="text-ink-accent hover:underline">
            Privacy Policy →
          </Link>
          <Link
            href="/refund-policy"
            className="text-ink-accent hover:underline"
          >
            Refund Policy →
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
