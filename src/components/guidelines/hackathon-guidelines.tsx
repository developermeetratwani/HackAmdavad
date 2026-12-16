'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Scale,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import Button from '@/components/ui/button';
import {
  eligibilityAndRules,
  guidelinesHeader,
  judgingCriteria,
} from '@/config/guidelines';

const cardIconMap: Record<string, React.ReactNode> = {
  eligibility: <Users className="size-5 text-[#F97316]" />,
  rules: <ShieldCheck className="size-5 text-[#F97316]" />,
  perks: <Award className="size-5 text-[#F97316]" />,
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
            className="rounded-2xl border-2 border-[#E8D5B5] bg-white p-6 flex flex-col justify-between shadow-sm hover:border-[#F97316] transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="w-11 h-11 rounded-xl bg-[#FFEDD5] border border-[#D4A853]/60 flex items-center justify-center">
                  {cardIconMap[card.id]}
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FFF9F0] border border-[#D4A853]/60 text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                  {card.badge}
                </span>
              </div>

              <h3 className="font-averta-std font-bold text-lg sm:text-xl text-[#171717] mb-4">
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

      {/* Judging Rubric Card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="rounded-3xl border-2 border-[#D4A853] bg-white p-6 sm:p-9 shadow-[0_10px_30px_-15px_rgba(249,115,22,0.2)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#E8D5B5]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#171717] text-[#F97316] flex items-center justify-center">
              <Scale className="size-5" />
            </div>
            <div>
              <h3 className="font-averta-std font-extrabold text-xl text-[#171717]">
                Jury Evaluation &amp; Judging Criteria
              </h3>
              <p className="text-xs sm:text-sm text-[#524a40]">
                Projects in both Online Qualifier &amp; Onsite Grand Finale are
                scored out of 100%
              </p>
            </div>
          </div>

          <Link href="/register">
            <Button
              variant="primary"
              className="py-2.5 px-5 text-sm font-bold flex items-center gap-2"
            >
              <Ticket className="size-4" />
              <span>Register Team (₹150 / Person)</span>
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {judgingCriteria.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#FFF9F0] border border-[#E8D5B5] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-averta-std font-bold text-[#171717] text-base">
                  {item.title}
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F97316] text-white text-xs font-extrabold">
                  {item.weight}
                </span>
              </div>
              <div
                className="w-full h-2 rounded-full bg-[#E8D5B5]/60 overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#D4A853]"
                  style={{ width: `${item.percentage}%` }}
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
