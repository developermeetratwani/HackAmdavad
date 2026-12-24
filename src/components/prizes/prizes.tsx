'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  cardTransition,
  SECTION_VIEWPORT,
  sectionTransition,
} from '@/lib/motion';
import { Award, Cloud, Gift, Sparkles, Trophy } from 'lucide-react';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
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

      {/* Grand Showcase Card with Sidi Saiyyed Ni Jali Architectural Filigree */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={SECTION_VIEWPORT}
        transition={sectionTransition()}
        className="relative isolate overflow-hidden rounded-3xl border-2 border-[#D4A853] bg-[#171717] px-8 pt-9 pb-12 sm:px-12 sm:pt-12 sm:pb-14 text-center shadow-[0_20px_50px_-15px_rgba(249,115,22,0.3)] mb-12"
      >
        {/* Recolored Sidi Saiyyed ki Jaali Tree-of-Life Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {/* Soft warm golden-hour backlight behind the arch */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 82% at 50% 60%, rgba(251,146,60,0.14) 0%, rgba(247,227,181,0.06) 46%, transparent 82%)',
            }}
          />
          <div className="absolute inset-0 flex items-center sm:items-end justify-center px-2 pt-2 pb-1.5 opacity-[0.26]">
            <SidiSaiyyedJali
              className="w-[106%] sm:w-auto sm:h-full max-w-none sm:max-w-full"
              strokeColor="#F7E3B5"
              accentColor="#FDBA74"
            />
          </div>
          {/* Light touch dark scrim directly behind white heading for crisp legibility */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 46% 38% at 50% 45%, rgba(23,23,23,0.18) 0%, rgba(23,23,23,0) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-[#F97316] mb-5 flex items-center justify-center shadow-lg">
            <Trophy className="size-8 text-white" />
          </div>

          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#171717]/80 border border-[#D4A853]/65 text-[#E5BC66] text-xs font-bold uppercase tracking-[0.2em] mb-4 backdrop-blur-xs">
            <Sparkles className="size-3.5 text-[#FB923C]" />
            {prizeHeader.availabilityLabel} • {prizeHeader.declarationStatus}
          </span>

          <h3 className="font-sketch-block font-normal text-3xl sm:text-4xl md:text-5xl text-[#F7F0E4] leading-tight mb-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
            Grand Prizes Available
          </h3>

          {/* Highlighted ₹15+ Lakhs Hero Callout */}
          <div className="my-2 px-6 py-3 rounded-2xl border-2 border-[#F97316] bg-[#241B15]/95 shadow-[0_12px_28px_-10px_rgba(249,115,22,0.45)]">
            <p className="font-averta-std text-xs font-bold uppercase tracking-[0.22em] text-[#E5BC66] mb-1">
              Total Gifts &amp; Rewards Worth Up To
            </p>
            <p className="font-grutch-shaded text-[clamp(2.5rem,7vw,4.8rem)] leading-none text-[#FB923C] tracking-wide">
              <span className="font-averta-std font-extrabold mr-1">₹</span>
              15+ LAKHS
            </p>
          </div>

          <p className="font-averta-std text-sm sm:text-base text-[#E8D5B5] max-w-xl mx-auto mt-4 px-4 py-1.5 rounded-xl bg-[#171717]/65 backdrop-blur-[2px] drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]">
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
            viewport={SECTION_VIEWPORT}
            transition={cardTransition(idx)}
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
