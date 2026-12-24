'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  cardTransition,
  SECTION_VIEWPORT,
  sectionTransition,
} from '@/lib/motion';
import { BookOpen, Handshake, Megaphone, Ticket, UserPlus } from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';
import { TextReveal } from '@/components/ui/text-reveal';
import { aboutConfig } from '@/config/about';
import { EVENT_CONFIG } from '@/config/event';

const About: React.FC = () => {
  return (
    <section
      className="relative pt-14 md:pt-16 pb-10 md:pb-12 px-4 sm:px-8"
      id="about"
    >
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={SECTION_VIEWPORT}
          transition={sectionTransition()}
          className="flex flex-col items-center text-center mb-8"
        >
          <AmdavadLogo
            className="h-20 sm:h-24 w-auto object-contain mb-4 drop-shadow-[0_6px_16px_rgba(249,115,22,0.25)]"
            width={280}
            height={96}
          />

          <h2 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.4rem,4.8vw,4.3rem)] leading-tight mb-3">
            {aboutConfig.title}
          </h2>

          {/* Blinking Orange Heritage Mark */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-surface-tint border border-[#F97316]/45">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F97316] opacity-80" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F97316]" />
            </span>
            <p className="font-averta-std text-xs sm:text-sm uppercase tracking-[0.22em] text-ink-accent font-bold mb-0">
              {aboutConfig.secondaryTagline}
            </p>
          </div>
        </motion.div>

        <div className="w-full flex flex-col items-center justify-center rounded-2xl border-2 border-border-gold/80 bg-surface-card p-6 sm:p-9 shadow-[0_10px_30px_-15px_rgba(249,115,22,0.22)] dark:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] mb-8">
          <TextReveal>{aboutConfig.description}</TextReveal>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {aboutConfig.highlights.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={cardTransition(idx)}
              className="rounded-xl border-2 border-border-subtle bg-surface-card p-5 text-center shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#F97316] hover:shadow-[0_14px_34px_-8px_rgba(249,115,22,0.38)] cursor-default"
            >
              <p className="text-xs font-bold uppercase tracking-widest text-ink-gold mb-1.5">
                {item.label}
              </p>
              <p className="font-averta-std font-bold text-ink-primary text-sm sm:text-base">
                <HighlightPrizeText text={item.value} />
              </p>
            </motion.div>
          ))}
        </div>

        {/* Quick-Reference Event Summary */}
        <div className="mt-7 rounded-2xl border-2 border-border-subtle bg-surface-card p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-4 mb-5 pb-5 border-b border-border-subtle">
            <div>
              <h3 className="font-averta-std font-bold text-ink-primary text-lg sm:text-xl">
                {EVENT_CONFIG.name} at a Glance
              </h3>
              <p className="font-averta-std text-xs sm:text-sm text-ink-secondary">
                Key details for student innovators, partners, and organizers
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#F97316] text-white border-2 border-[#171717] shadow-[0px_4px_0px_0px_#171717,inset_0_0_0_2px_#FB923C] text-xs sm:text-sm font-bold hover:brightness-105 active:translate-y-0.5 transition-transform duration-150"
              >
                <Ticket className="size-4 shrink-0" aria-hidden="true" />
                <span>Register Now (₹99)</span>
              </Link>
              <Link
                href="/join"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
              >
                <UserPlus
                  className="size-4 text-[#F97316] shrink-0"
                  aria-hidden="true"
                />
                <span>Join Team</span>
              </Link>
              <Link
                href="/sponsor"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
              >
                <Handshake
                  className="size-4 text-[#F97316] shrink-0"
                  aria-hidden="true"
                />
                <span>Partner With Us</span>
              </Link>
              <Link
                href="/volunteer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
              >
                <Megaphone
                  className="size-4 text-[#F97316] shrink-0"
                  aria-hidden="true"
                />
                <span>Volunteer Crew</span>
              </Link>
              <Link
                href="/brochure"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
              >
                <BookOpen
                  className="size-4 text-[#F97316] shrink-0"
                  aria-hidden="true"
                />
                <span>Event Brochures</span>
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div>
              <dt className="font-bold text-ink-primary">
                What is Amdavad Hacks 2027?
              </dt>
              <dd className="text-ink-secondary mt-0.5 leading-relaxed">
                An independent, student-led {EVENT_CONFIG.format.toLowerCase()}{' '}
                in {EVENT_CONFIG.location} combining an Online Qualifier with an
                Onsite Grand Finale.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-ink-primary">
                Tracks &amp; Problem Statements
              </dt>
              <dd className="text-ink-secondary mt-0.5 leading-relaxed">
                8 proposed tracks — AI, FinTech, EdTech, HealthTech,
                Sustainability, Smart Cities, Cybersecurity, and Open Innovation
                — with final problem statements announcing soon.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-ink-primary">Prizes &amp; Perks</dt>
              <dd className="text-ink-secondary mt-0.5 leading-relaxed">
                <HighlightPrizeText text={EVENT_CONFIG.prizePoolHeadline} /> —
                curated gifts, tech products, merchandise, software credits, and
                verified certificates.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-ink-primary">
                Tickets &amp; Team Size
              </dt>
              <dd className="text-ink-secondary mt-0.5 leading-relaxed">
                {EVENT_CONFIG.registrationFeeStatus}. Venue:{' '}
                {EVENT_CONFIG.venueStatus} ({EVENT_CONFIG.datesStatus}).
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
};

export default About;
