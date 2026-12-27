'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { cardTransition, SECTION_VIEWPORT } from '@/lib/motion';
import { formatConfig } from '@/config/format';
import { tracksConfig } from '@/config/tracks';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';

export default function HackathonFormat() {
  return (
    <section
      id="format"
      className="pt-8 md:pt-10 pb-10 md:pb-14 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-14">
        <h2 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {formatConfig.heading}
        </h2>
        <p className="text-ink-secondary font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {formatConfig.subheading}
        </p>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-12 items-stretch">
        {/* Desktop Connecting Bridge Arrow */}
        <div
          aria-hidden="true"
          className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-[#F97316] border-4 border-surface-page text-white items-center justify-center text-lg font-bold shadow-[0_10px_28px_-6px_rgba(249,115,22,0.75)]"
        >
          →
        </div>

        {/* Mobile Connecting Down Arrow */}
        <div
          aria-hidden="true"
          className="flex md:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#F97316] border-4 border-surface-page text-white items-center justify-center text-base font-bold shadow-lg"
        >
          ↓
        </div>

        {formatConfig.rounds.map((round, index) => {
          const isFinale = round.roundNumber === 2;

          return (
            <motion.div
              key={round.roundNumber}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={cardTransition(index)}
              className={`relative flex flex-col justify-between rounded-3xl border-2 p-7 sm:p-9 transition-all duration-300 hover:-translate-y-1.5 overflow-hidden ${
                isFinale
                  ? 'border-[#D4A853] bg-gradient-to-br from-[#171717] via-[#24211E] to-[#171717] text-[#F7F0E4] shadow-[0_18px_45px_-16px_rgba(249,115,22,0.38)] hover:border-[#F97316]'
                  : 'border-border-gold bg-gradient-to-b from-surface-card via-surface-card-soft to-surface-elevated text-ink-primary shadow-[0_12px_34px_-14px_rgba(249,115,22,0.2)] dark:shadow-[0_18px_42px_-16px_rgba(0,0,0,0.65)] hover:border-[#F97316] hover:shadow-[0_16px_38px_-12px_rgba(249,115,22,0.32)]'
              }`}
            >
              {/* Subtle Oversized Watermark Number */}
              <span
                aria-hidden="true"
                className={`pointer-events-none select-none font-sketch-block text-[7rem] leading-none absolute top-3 right-5 ${
                  isFinale ? 'text-[#D4A853]/12' : 'text-[#F97316]/10'
                }`}
              >
                0{round.roundNumber}
              </span>

              <div className="relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <span
                    className={`font-sketch-block text-5xl leading-none ${
                      isFinale ? 'text-[#FB923C]' : 'text-[#F97316]'
                    }`}
                  >
                    0{round.roundNumber}
                  </span>
                  <span
                    className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border ${
                      isFinale
                        ? 'bg-[#F97316]/20 text-[#FB923C] border-[#D4A853]/55'
                        : 'bg-surface-tint text-ink-accent border-[#F97316]/35'
                    }`}
                  >
                    {round.mode}
                  </span>
                </div>

                <h3
                  className={`font-averta-std font-extrabold text-xl sm:text-2xl leading-snug mb-2 ${
                    isFinale ? 'text-[#F7F0E4]' : 'text-ink-primary'
                  }`}
                >
                  Round {round.roundNumber} — {round.title}
                </h3>

                <p
                  className={`text-xs font-bold uppercase tracking-wider mb-4 ${
                    isFinale ? 'text-[#E5BC66]' : 'text-ink-gold'
                  }`}
                >
                  {round.location} • Dates: {round.dateStatus}
                </p>

                <p
                  className={`font-averta-std text-sm sm:text-base leading-relaxed mb-6 ${
                    isFinale ? 'text-[#E8D5B5]' : 'text-ink-secondary'
                  }`}
                >
                  {round.description}
                </p>
              </div>

              <ul
                className={`relative z-10 space-y-2.5 pt-5 border-t ${
                  isFinale ? 'border-[#D4A853]/30' : 'border-border-subtle'
                }`}
              >
                {round.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className={`flex items-start gap-2.5 text-sm font-medium ${
                      isFinale ? 'text-[#F7F0E4]' : 'text-ink-primary'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rotate-45 bg-[#F97316] shrink-0 mt-2"
                    />
                    <span>
                      <HighlightPrizeText text={highlight} />
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>

      {/* Compact Proposed Tracks Strip — keeps all 8 tracks visible using existing pill style */}
      <div className="mt-10 text-center space-y-3">
        <p className="font-averta-std text-xs font-bold uppercase tracking-[0.2em] text-ink-gold">
          8 Proposed Tracks
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {tracksConfig.tracks.map((track) => (
            <Link
              key={track.id}
              href={`/guide#tracks`}
              className="px-3.5 py-1.5 rounded-full bg-surface-card border border-border-gold/70 text-xs sm:text-sm font-semibold text-ink-primary hover:border-[#F97316] hover:text-ink-accent transition-colors"
            >
              {track.title}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
