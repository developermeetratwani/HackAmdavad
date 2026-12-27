'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  cardTransition,
  SECTION_VIEWPORT,
  sectionTransition,
} from '@/lib/motion';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import { usePrizePool } from '@/components/providers/prize-pool-provider';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';
import { prizeHeader, rewardHighlights } from '@/config/prizes';

export default function Prizes({ compact = false }: { compact?: boolean }) {
  const { prizePoolLabel } = usePrizePool();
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
        {/* Recolored Sidi Saiyyed ki Jaali Tree-of-Life Backdrop — anchored flush bottom, unclipped on phone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Soft warm golden-hour backlight behind the arch */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 78% at 50% 75%, rgba(251,146,60,0.13) 0%, rgba(247,227,181,0.05) 48%, transparent 82%)',
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.16] sm:opacity-[0.20]">
            <SidiSaiyyedJali
              variant="portrait"
              className="w-full h-full sm:hidden"
              strokeColor="#F7E3B5"
              accentColor="#FDBA74"
              animate={false}
              style={{
                WebkitMaskSize: 'cover',
                maskSize: 'cover',
                WebkitMaskPosition: 'center bottom',
                maskPosition: 'center bottom',
              }}
            />
            <SidiSaiyyedJali
              className="hidden sm:block h-full w-auto max-w-[92%]"
              strokeColor="#F7E3B5"
              accentColor="#FDBA74"
              animate={false}
            />
          </div>
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(23,23,23,0.45) 0%, rgba(23,23,23,0.18) 50%, rgba(23,23,23,0.1) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <span className="inline-flex items-center px-4 py-1 rounded-full bg-[#171717]/92 border border-[#D4A853]/65 text-[#E5BC66] text-xs font-bold uppercase tracking-[0.2em] mb-4">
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
              {prizePoolLabel.toUpperCase()}
            </p>
          </div>

          <p className="font-averta-std text-sm sm:text-base text-[#E8D5B5] max-w-xl mx-auto mt-4 px-4 py-1.5 rounded-xl bg-[#171717]/88">
            Specific prize tiers, gift packages, and track awards will be
            declared later. Stay tuned for official announcements.
          </p>

          {compact && (
            <Link
              href="/rewards"
              className="mt-6 inline-flex items-center justify-center px-6 py-2.5 rounded bg-[#F97316] text-white border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853,inset_0_0_0_2px_#FB923C] text-xs sm:text-sm font-bold hover:brightness-105 active:translate-y-0.5 transition-transform duration-150"
            >
              View All Prizes &amp; Rewards →
            </Link>
          )}
        </div>
      </motion.div>

      {/* Balanced 4-column Reward Highlights Grid */}
      {!compact && (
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
                  <span className="font-averta-std font-black text-2xl leading-none text-[#F97316]">
                    0{idx + 1}
                  </span>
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
      )}
    </section>
  );
}
