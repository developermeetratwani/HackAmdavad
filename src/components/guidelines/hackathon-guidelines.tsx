'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  cardTransition,
  SECTION_VIEWPORT,
  sectionTransition,
} from '@/lib/motion';
import {
  eligibilityAndRules,
  guidelinesHeader,
  judgingCriteria,
} from '@/config/guidelines';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';

export default function HackathonGuidelines({
  compact = false,
}: {
  compact?: boolean;
}) {
  if (compact) {
    const eligibility = eligibilityAndRules[0];
    return (
      <section
        id="rules"
        className="pt-8 md:pt-10 pb-14 md:pb-16 px-4 sm:px-8 max-w-5xl mx-auto"
      >
        <div className="text-center mb-8">
          <h2 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.4rem,4.8vw,4.5rem)] leading-none mb-3">
            {guidelinesHeader.heading}
          </h2>
          <p className="text-ink-secondary font-averta-std max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Quick eligibility snapshot — view the full rulebook, judging
            weights, and Live Crowd Voting details in our guide.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={SECTION_VIEWPORT}
          transition={sectionTransition()}
          className="rounded-2xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-surface-elevated border border-border-gold/70 text-[11px] font-bold uppercase tracking-wider text-ink-accent mb-2">
                {eligibility.badge}
              </span>
              <h3 className="font-averta-std font-extrabold text-lg sm:text-xl text-ink-primary">
                {eligibility.title}
              </h3>
            </div>
            <Link
              href="/guide"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded bg-[#F97316] text-white border-2 border-[#171717] shadow-[0px_4px_0px_0px_#171717,inset_0_0_0_2px_#FB923C] text-xs sm:text-sm font-bold hover:brightness-105 active:translate-y-0.5 transition-transform duration-150 whitespace-nowrap"
            >
              View Full Rules &amp; Judging Criteria →
            </Link>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
            {eligibility.points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm text-ink-secondary leading-relaxed"
              >
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rotate-45 bg-[#F97316] shrink-0 mt-2"
                />
                <span>
                  <HighlightPrizeText text={point} />
                </span>
              </li>
            ))}
          </ul>
        </motion.div>
      </section>
    );
  }

  return (
    <section
      id="rules"
      className="pt-8 md:pt-10 pb-14 md:pb-16 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-12">
        <h2 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.4rem,4.8vw,4.5rem)] leading-none mb-4">
          {guidelinesHeader.heading}
        </h2>
        <p className="text-ink-secondary font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {guidelinesHeader.subheading}
        </p>
      </div>

      {/* 3-Column Eligibility, Rules & Perks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {eligibilityAndRules.map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={SECTION_VIEWPORT}
            transition={cardTransition(idx)}
            className="group rounded-2xl border-2 border-border-subtle bg-gradient-to-b from-surface-card to-surface-elevated p-6 flex flex-col justify-between shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F97316] hover:shadow-[0_14px_34px_-10px_rgba(249,115,22,0.3)]"
          >
            <div>
              <div className="mb-4">
                <span className="inline-block px-3 py-1 rounded-full bg-surface-elevated border border-border-gold/70 text-[11px] font-bold uppercase tracking-wider text-ink-accent">
                  {card.badge}
                </span>
              </div>

              <h3 className="font-averta-std font-extrabold text-lg sm:text-xl text-ink-primary mb-4">
                {card.title}
              </h3>

              <ul className="space-y-2.5">
                {card.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-sm text-ink-secondary leading-relaxed"
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rotate-45 bg-[#F97316] shrink-0 mt-2"
                    />
                    <span>
                      <HighlightPrizeText text={point} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Judging Rubric Card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={SECTION_VIEWPORT}
        transition={sectionTransition()}
        className="rounded-3xl border-2 border-border-gold bg-surface-card overflow-hidden shadow-[0_12px_36px_-14px_rgba(249,115,22,0.22)] dark:shadow-[0_18px_42px_-16px_rgba(0,0,0,0.65)]"
      >
        <div className="bg-gradient-to-r from-[#171717] via-[#24211E] to-[#171717] border-b-2 border-[#D4A853] px-6 sm:px-9 py-6">
          <h3 className="font-averta-std font-extrabold text-xl text-[#F7F0E4]">
            Jury Evaluation &amp; Judging Criteria
          </h3>
          <p className="text-xs sm:text-sm text-[#E8D5B5] mt-1">
            Projects in both Online Qualifier &amp; Onsite Grand Finale are
            scored out of 100%
          </p>
        </div>

        <div className="p-6 sm:p-9 grid grid-cols-1 md:grid-cols-2 gap-5">
          {judgingCriteria.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl bg-surface-elevated border border-border-subtle p-5 space-y-2.5 hover:border-border-gold transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-averta-std font-bold text-ink-primary text-base">
                  {item.title}
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-xs font-extrabold tabular-nums shadow-sm">
                  {item.weight}
                </span>
              </div>
              <div
                className="w-full h-2.5 rounded-full bg-border-subtle overflow-hidden"
                aria-hidden="true"
              >
                <motion.div
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: 0.75,
                    delay: idx * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{
                    width: `${item.percentage}%`,
                    transformOrigin: 'left center',
                  }}
                  className="h-full rounded-full bg-[#F97316]"
                />
              </div>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        {/* Standout Crowd Voting Spotlight */}
        <div className="mx-6 sm:mx-9 mb-6 sm:mb-9 rounded-2xl border-2 border-[#F97316] bg-gradient-to-r from-[#171717] via-[#241B15] to-[#171717] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[0_12px_30px_-14px_rgba(249,115,22,0.55)]">
          <div className="space-y-1.5">
            <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#F97316]/20 border border-[#F97316]/60 text-[#FB923C] text-[11px] font-bold uppercase tracking-widest">
              First-of-Its-Kind • Offline Grand Finale Only
            </span>
            <h4 className="font-averta-std font-extrabold text-lg sm:text-xl text-[#F7F0E4]">
              Live Crowd Voting (Onsite Finale)
            </h4>
            <p className="font-averta-std text-xs sm:text-sm text-[#E8D5B5] leading-relaxed max-w-2xl">
              We are bringing{' '}
              <strong className="text-[#FB923C]">Live Crowd Voting</strong>{' '}
              exclusively to the{' '}
              <strong className="text-[#F7F0E4]">
                Offline Grand Finale in Ahmedabad
              </strong>{' '}
              (not the Online Round) — letting onsite finalists and the crowd
              vote for standout projects alongside our official jury panel.
              Exact voting format &amp; rules will be announced before the
              finale.
            </p>
          </div>
          <span className="shrink-0 self-start sm:self-center inline-flex items-center px-4 py-2 rounded-xl bg-[#F97316] text-white font-averta-std text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-sm">
            Crowd Voting
          </span>
        </div>
      </motion.div>
    </section>
  );
}
