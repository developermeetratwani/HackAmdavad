import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EVENT_CONFIG } from '@/config/event';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Code of Conduct',
  description:
    'Official Code of Conduct, originality guidelines, safety rules, and reporting policy for Amdavad Hacks 2027.',
  path: '/code-of-conduct',
});

export default function CodeOfConductPage() {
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
            Community Standards
          </span>
          <h1 className="font-sketch-block text-3xl sm:text-4xl text-ink-primary">
            Code of Conduct
          </h1>
          <p className="text-xs text-ink-muted">
            Applies to all participants, mentors, volunteers, sponsors, judges,
            and organizers across online and onsite venues.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            1. Respectful &amp; Harassment-Free Environment
          </h2>
          <p>
            Amdavad Hacks 2027 is dedicated to a safe, welcoming, and inclusive
            experience for builders of every background, school, college, gender
            identity, age, disability, religion, or skill level. Harassment,
            bullying, discrimination, hate speech, intimidation, unwanted
            physical contact, or disruptive behavior in person, on Discord, on
            WhatsApp, or on social channels will not be tolerated.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            2. Originality &amp; Fair Play
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Core application code, designs, and prototypes submitted for
              judging must be created specifically for Amdavad Hacks 2027.
            </li>
            <li>
              Open-source libraries, public datasets, SDKs, and AI/cloud APIs
              are permitted with clear attribution in your README and pitch.
            </li>
            <li>
              Plagiarism, submitting pre-built projects as new work, falsifying
              identity/team details, or tampering with judging scores results in
              immediate disqualification.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            3. Platform Safety &amp; No Unauthorized Testing
          </h2>
          <p>
            Do not attempt to exploit, scrape aggressively, bypass payments, or
            run unauthorized security testing against{' '}
            <strong>amdavadhacks.com</strong>, partner infrastructure, or other
            teams’ projects. If you discover a vulnerability, report it
            privately to{' '}
            <a
              href="mailto:team@amdavadhacks.com"
              className="text-ink-accent font-semibold underline"
            >
              team@amdavadhacks.com
            </a>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            4. Enforcement &amp; Consequences
          </h2>
          <p>
            Anyone asked to stop unacceptable behavior is expected to comply
            immediately. Organizers may issue a warning, revoke Discord or venue
            access, disqualify a team without refund, or escalate serious safety
            incidents to venue security or local authorities.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink-primary">
            5. Reporting an Incident
          </h2>
          <p>
            If you experience or witness a violation, please contact the
            organizing team confidentially at{' '}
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
            . Onsite participants can also alert any organizer desk or volunteer
            lead directly.
          </p>
        </section>

        <div className="pt-4 border-t border-border-subtle flex flex-wrap gap-4 text-xs font-bold">
          <Link href="/terms" className="text-ink-accent hover:underline">
            Terms &amp; Conditions →
          </Link>
          <Link href="/privacy" className="text-ink-accent hover:underline">
            Privacy Policy →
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
