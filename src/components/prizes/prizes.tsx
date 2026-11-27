'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Award, Cloud, Gift, Sparkles, Trophy } from 'lucide-react';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import {
  prizeHeader,
  RewardHighlight,
  rewardHighlights,
} from '@/config/prizes';
import Typography from '../Typography';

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
      className="relative py-20 md:py-28 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-12">
        <Typography.H1 className="text-center font-normal font-wc-rough-trad text-[#F97316] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {prizeHeader.title}
        </Typography.H1>
        <p className="text-[#524a40] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {prizeHeader.subtitle}
        </p>
      </div>

      {/* Grand Showcase Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl border-2 border-[#D4A853] bg-gradient-to-br from-[#171717] via-[#24211E] to-[#171717] p-8 sm:p-12 text-center shadow-[0_20px_50px_-15px_rgba(249,115,22,0.35)] mb-12"
      >
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-10">
          <SidiSaiyyedJali
            className="w-[460px] h-auto"
            strokeColor="#D4A853"
            accentColor="#F97316"
            animate={false}
          />
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#D4A853] p-0.5 mb-5 shadow-lg">
            <div className="w-full h-full rounded-[14px] bg-[#171717] flex items-center justify-center">
              <Trophy className="size-8 text-[#F97316]" />
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#F97316]/15 border border-[#D4A853]/50 text-[#D4A853] text-xs font-bold uppercase tracking-[0.2em] mb-3">
            <Sparkles className="size-3.5 text-[#F97316]" />
            {prizeHeader.availabilityLabel} • {prizeHeader.declarationStatus}
          </span>

          <h2 className="font-sketch-block font-normal text-3xl sm:text-5xl md:text-6xl text-[#FFF9F0] leading-tight mb-3">
            Grand Prizes Available
          </h2>

          <p className="font-averta-std font-bold text-lg sm:text-xl text-[#F97316] mb-3">
            Gifts &amp; Rewards Worth Up to ₹60,000
          </p>

          <p className="font-averta-std text-sm sm:text-base text-[#E8D5B5] max-w-xl mx-auto">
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
            className="group rounded-2xl border-2 border-[#E8D5B5] bg-white p-6 flex flex-col justify-between shadow-sm hover:border-[#F97316] hover:-translate-y-1 transition-all duration-300"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#FFEDD5] text-[#F97316] flex items-center justify-center border border-[#D4A853]/60 group-hover:bg-[#F97316] group-hover:text-white transition-colors">
                  {rewardIcons[reward.iconName]}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#FFF9F0] border border-[#D4A853]/60 text-[11px] font-semibold text-[#C2410C] uppercase tracking-wider">
                  {reward.badge}
                </span>
              </div>

              <h3 className="font-averta-std font-bold text-[#171717] text-lg mb-2 leading-snug">
                {reward.title}
              </h3>

              <p className="font-averta-std text-[#524a40] text-sm leading-relaxed">
                {reward.description}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-[#E8D5B5]/80 flex items-center justify-between text-xs font-semibold text-[#D4A853]">
              <span>Status</span>
              <span className="text-[#F97316]">Declared Later</span>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
