'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  cardTransition,
  SECTION_VIEWPORT,
  sectionTransition,
} from '@/lib/motion';
import { Award, CheckCircle2, Scale, ShieldCheck, Users } from 'lucide-react';
import {
  eligibilityAndRules,
  guidelinesHeader,
  judgingCriteria,
} from '@/config/guidelines';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';

const cardIconMap: Record<string, React.ReactNode> = {
  eligibility: <Users className="size-5" />,
  rules: <ShieldCheck className="size-5" />,
  perks: <Award className="size-5" />,
};

export default function HackathonGuidelines() {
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
              <div className="flex items-center justify-between gap-2 mb-5">
                <div className="w-11 h-11 rounded-xl bg-surface-tint text-[#F97316] border border-border-gold/60 flex items-center justify-center group-hover:bg-[#F97316] group-hover:text-white transition-colors duration-300">
                  {cardIconMap[card.id]}
                </div>
                <span className="px-3 py-1 rounded-full bg-surface-elevated border border-border-gold/70 text-[11px] font-bold uppercase tracking-wider text-ink-accent">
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
                    <CheckCircle2 className="size-4 text-[#F97316] shrink-0 mt-0.5" />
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
        <div className="bg-gradient-to-r from-[#171717] via-[#24211E] to-[#171717] border-b-2 border-[#D4A853] px-6 sm:px-9 py-6 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#F97316]/15 border border-[#D4A853]/60 text-[#FB923C] flex items-center justify-center shrink-0">
            <Scale className="size-5" />
          </div>
          <div>
            <h3 className="font-averta-std font-extrabold text-xl text-[#F7F0E4]">
              Jury Evaluation &amp; Judging Criteria
            </h3>
            <p className="text-xs sm:text-sm text-[#E8D5B5]">
              Projects in both Online Qualifier &amp; Onsite Grand Finale are
              scored out of 100%
            </p>
          </div>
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
      </motion.div>
    </section>
  );
}
