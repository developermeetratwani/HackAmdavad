'use client';

import React from 'react';
import { motion } from 'motion/react';
import { MapPin, Ticket, Trophy } from 'lucide-react';

import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import HeroButtons from '@/components/hero/hero-buttons';
import { EVENT_CONFIG } from '@/config/event';
import Typography from '../Typography';

export const AmdavadHero = () => {
  return (
    <div className="relative w-full overflow-hidden pt-10 pb-6 px-[5vw]">
      <div className="relative z-10 flex flex-col items-center justify-center max-w-5xl mx-auto">
        <div className="w-full flex flex-col items-center text-center mx-auto max-w-4xl">
          {/* Brand Logo */}
          <div className="mb-4">
            <AmdavadLogo
              className="h-20 xl:h-24 w-auto object-contain mx-auto drop-shadow-[0_6px_18px_rgba(212,168,83,0.35)]"
              width={320}
              height={110}
              priority
            />
          </div>

          {/* Architectural Blueprint Frame with Adaptive Light/Dark Surfaces */}
          <div className="relative isolate w-full pt-8 pb-10 px-7 xl:px-12 border-2 border-border-gold rounded-2xl bg-gradient-to-b from-surface-hero-top/95 to-surface-hero-bottom/80 backdrop-blur-xs shadow-[0_18px_48px_-16px_rgba(249,115,22,0.28)] dark:shadow-[0_22px_58px_-18px_rgba(0,0,0,0.75)]">
            {/* Sidi Saiyyed Ni Jali Tree-of-Life Architectural Filigree */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[calc(1rem-2px)]"
            >
              {/* Warm golden-hour glow behind the central arch */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 70% 82% at 50% 60%, rgba(249,115,22,0.08) 0%, rgba(212,168,83,0.06) 48%, transparent 82%)',
                }}
              />
              {/* Exact Sidi Saiyyed ki Jaali in balanced sandstone-gold & warm saffron */}
              <div className="absolute inset-0 flex items-end justify-center px-2 pt-1 pb-1 opacity-[0.24] dark:opacity-[0.26]">
                <SidiSaiyyedJali
                  className="h-full w-auto max-w-full"
                  strokeColor="#D4A853"
                  accentColor="#F97316"
                />
              </div>
              {/* Gentle center scrim so AMDAVAD HACKS 2027 stays crisp while the Jaali remains clearly visible */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 48% 40% at 50% 32%, color-mix(in oklab, var(--surface-hero-top) 24%, transparent) 0%, transparent 100%)',
                }}
              />
            </div>

            {/* Corner Sandstone & Orange Diamond Accents */}
            <span
              aria-hidden="true"
              className="absolute -top-2 -left-2 z-20 w-3.5 h-3.5 bg-[#F97316] border border-surface-page rotate-45"
            />
            <span
              aria-hidden="true"
              className="absolute -top-2 -right-2 z-20 w-3.5 h-3.5 bg-[#F97316] border border-surface-page rotate-45"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-2 -left-2 z-20 w-3.5 h-3.5 bg-[#D4A853] border border-surface-page rotate-45"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-2 -right-2 z-20 w-3.5 h-3.5 bg-[#D4A853] border border-surface-page rotate-45"
            />

            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.08 }}
              >
                <Typography.Display className="font-sketch-block font-normal tracking-tight text-ink-primary !text-[clamp(2.6rem,5.2vw,4.8rem)] leading-[1.06] mb-2">
                  <span className="text-[#F97316] font-grutch-shaded">
                    AMDAVAD
                  </span>{' '}
                  HACKS <span className="text-ink-gold">2027</span>
                </Typography.Display>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.2 }}
                className="font-averta-std text-lg xl:text-2xl font-semibold text-ink-secondary tracking-wide mb-5"
              >
                {EVENT_CONFIG.tagline}
              </motion.p>

              {/* Prominent ₹15+ Lakhs Prize Pool Spotlight */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.28 }}
                className="flex justify-center mb-4"
              >
                <div className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-[#171717] border-2 border-[#D4A853] shadow-[0_12px_32px_-8px_rgba(249,115,22,0.55)]">
                  <span className="w-10 h-10 rounded-xl bg-[#F97316] flex items-center justify-center shrink-0">
                    <Trophy className="size-5 text-white" aria-hidden="true" />
                  </span>
                  <div className="text-left leading-none">
                    <span className="block font-averta-std text-[11px] font-bold uppercase tracking-[0.2em] text-[#E5BC66] mb-1">
                      Grand Prizes Worth Up To
                    </span>
                    <span className="block font-grutch-shaded text-2xl xl:text-3xl text-[#FB923C] tracking-wide">
                      <span className="font-averta-std font-extrabold mr-0.5">
                        ₹
                      </span>
                      15+ LAKHS
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Secondary Badges: Location & Entry Fee */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.34 }}
                className="flex flex-wrap items-center justify-center gap-3 mb-2"
              >
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-card text-ink-primary border-2 border-border-gold font-averta-std font-semibold text-sm xl:text-base">
                  <MapPin className="size-4 text-[#F97316] shrink-0" />
                  {EVENT_CONFIG.location}
                </span>

                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-tint text-ink-accent border border-[#F97316]/45 font-averta-std font-bold text-xs xl:text-sm">
                  <Ticket className="size-4 text-ink-brand shrink-0" />
                  ₹99 / Person (Online Round) • Solo &amp; Teams (1–4)
                </span>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.38 }}
                className="inline-block font-averta-std text-xs xl:text-[13px] text-ink-secondary mt-3 px-4 py-1.5 rounded-xl bg-surface-hero-top/75 backdrop-blur-[2px] max-w-2xl mx-auto leading-relaxed"
              >
                <strong className="text-ink-accent">Fee Note:</strong> ₹99
                covers the Online Qualifier round. Teams shortlisted for the
                Offline Grand Finale pay an additional{' '}
                <strong className="text-ink-primary">
                  ₹300–₹500 (approx.)
                </strong>{' '}
                depending on final event costs.
              </motion.p>
            </div>
          </div>

          <HeroButtons />
        </div>
      </div>
    </div>
  );
};
