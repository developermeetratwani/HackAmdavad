'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, Scale, ShieldCheck, Users } from 'lucide-react';
import {
  eligibilityAndRules,
  guidelinesHeader,
  judgingCriteria,
} from '@/config/guidelines';

const cardIconMap: Record<string, React.ReactNode> = {
  eligibility: <Users className="size-5" />,
  rules: <ShieldCheck className="size-5" />,
  perks: <Award className="size-5" />,
};

export default function HackathonGuidelines() {
  return (
    <section
      id="rules"
      className="py-20 md:py-24 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-12">
        <h2 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.4rem,4.8vw,4.5rem)] leading-none mb-4">
          {guidelinesHeader.heading}
        </h2>
        <p className="text-[#524a40] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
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
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
            className="group rounded-2xl border-2 border-[#E8D5B5] bg-gradient-to-b from-white to-[#FFF9F0] p-6 flex flex-col justify-between shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F97316] hover:shadow-[0_14px_34px_-10px_rgba(249,115,22,0.35)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <div className="w-11 h-11 rounded-xl bg-[#FFEDD5] text-[#F97316] border border-[#D4A853]/60 flex items-center justify-center group-hover:bg-[#F97316] group-hover:text-white transition-colors duration-300">
                  {cardIconMap[card.id]}
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FFF9F0] border border-[#D4A853]/70 text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                  {card.badge}
                </span>
              </div>

              <h3 className="font-averta-std font-extrabold text-lg sm:text-xl text-[#171717] mb-4">
                {card.title}
              </h3>

              <ul className="space-y-2.5">
                {card.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-sm text-[#524a40] leading-relaxed"
                  >
                    <CheckCircle2 className="size-4 text-[#F97316] shrink-0 mt-1" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Judging Rubric Card (Register Team button removed as requested) */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="rounded-3xl border-2 border-[#D4A853] bg-white overflow-hidden shadow-[0_12px_36px_-14px_rgba(249,115,22,0.22)]"
      >
        <div className="bg-gradient-to-r from-[#171717] via-[#24211E] to-[#171717] border-b-2 border-[#D4A853] px-6 sm:px-9 py-6 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#F97316]/15 border border-[#D4A853]/60 text-[#F97316] flex items-center justify-center shrink-0">
            <Scale className="size-5.5" />
          </div>
          <div>
            <h3 className="font-averta-std font-extrabold text-xl text-[#FFF9F0]">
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
              className="rounded-2xl bg-[#FFF9F0] border border-[#E8D5B5] p-5 space-y-2.5 hover:border-[#D4A853] transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-averta-std font-bold text-[#171717] text-base">
                  {item.title}
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white text-xs font-extrabold tabular-nums shadow-sm">
                  {item.weight}
                </span>
              </div>
              <div
                className="w-full h-2.5 rounded-full bg-[#E8D5B5]/70 overflow-hidden"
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
                  className="h-full rounded-full bg-gradient-to-r from-[#C2410C] via-[#F97316] to-[#D4A853]"
                />
              </div>
              <p className="text-xs sm:text-sm text-[#524a40] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
