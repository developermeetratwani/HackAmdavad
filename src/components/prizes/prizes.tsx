'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Award, Cloud, Gift, Sparkles, Trophy } from 'lucide-react';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';
import {
  prizeHeader,
  RewardHighlight,
  rewardHighlights,
} from '@/config/prizes';

const rewardIcons: Record<RewardHighlight['iconName'], React.ReactNode> = {
  trophy: <Trophy className="size-6" />,
  gift: <Gift className="size-6" />,
  cloud: <Cloud className="size-6" />,
  award: <Award className="size-6" />,
};

export default function Prizes() {
  return (
    <section
      id="prizes"
      className="relative py-16 md:py-20 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-10">
        <h2 className="text-center font-normal font-wc-rough-trad text-[#F97316] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {prizeHeader.title}
        </h2>
        <p className="text-ink-secondary font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          <HighlightPrizeText text={prizeHeader.subtitle} />
        </p>
      </div>

      {/* Clean Solid Grand Showcase Card (no background watermark or gradient) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl border-2 border-[#D4A853] bg-[#171717] p-8 sm:p-12 text-center shadow-[0_20px_50px_-15px_rgba(249,115,22,0.3)] mb-12"
      >
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-[#F97316] mb-5 flex items-center justify-center shadow-lg">
            <Trophy className="size-8 text-white" />
          </div>

          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#F97316]/15 border border-[#D4A853]/55 text-[#E5BC66] text-xs font-bold uppercase tracking-[0.2em] mb-4">
            <Sparkles className="size-3.5 text-[#FB923C]" />
            {prizeHeader.availabilityLabel} • {prizeHeader.declarationStatus}
          </span>

          <h3 className="font-sketch-block font-normal text-3xl sm:text-4xl md:text-5xl text-[#F7F0E4] leading-tight mb-3">
            Grand Prizes Available
          </h3>

          {/* Highlighted ₹15+ Lakhs Hero Callout */}
          <div className="my-2 px-6 py-3 rounded-2xl border-2 border-[#F97316] bg-[#241B15]">
            <p className="font-averta-std text-xs font-bold uppercase tracking-[0.22em] text-[#E5BC66] mb-1">
              Total Gifts &amp; Rewards Worth Up To
            </p>
            <p className="font-sketch-block text-[clamp(2.5rem,7vw,4.8rem)] leading-none text-[#FB923C] tracking-wide">
              ₹15+ LAKHS
            </p>
          </div>

          <p className="font-averta-std text-sm sm:text-base text-[#E8D5B5] max-w-xl mx-auto mt-4">
            Specific prize tiers, gift packages, and track awards will be
            declared later. Stay tuned for official announcements.
          </p>
        </div>
      </motion.div>

      {/* Balanced 4-column Reward Highlights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {rewardHighlights.map((reward, idx) => (
          <motion.div
            key={reward.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.08 }}
            className="group rounded-2xl border-2 border-border-subtle bg-surface-card p-6 flex flex-col justify-between shadow-sm hover:border-[#F97316] hover:-translate-y-1 transition-all duration-300"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="w-12 h-12 rounded-xl bg-surface-tint text-[#F97316] flex items-center justify-center border border-border-gold/60 group-hover:bg-[#F97316] group-hover:text-white transition-colors">
                  {rewardIcons[reward.iconName]}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-surface-elevated border border-border-gold/60 text-[11px] font-semibold text-ink-accent uppercase tracking-wider">
                  {reward.badge}
                </span>
              </div>

              <h3 className="font-averta-std font-bold text-ink-primary text-lg mb-2 leading-snug">
                {reward.title}
              </h3>

              <p className="font-averta-std text-ink-secondary text-sm leading-relaxed">
                <HighlightPrizeText text={reward.description} />
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-border-subtle flex items-center justify-between text-xs font-semibold text-ink-gold">
              <span>Status</span>
              <span className="text-ink-accent">Declared Later</span>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
