'use client';

import React from 'react';
import { motion } from 'motion/react';
import { MapPin, Ticket, Trophy } from 'lucide-react';

import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import { EVENT_CONFIG } from '@/config/event';
import Typography from '../Typography';
import HeroButtons from './hero-buttons';

export const HeroMobile = React.memo(() => {
  return (
    <div className="relative w-full overflow-hidden px-4 pt-6 pb-6">
      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-ink-accent text-xs font-bold font-averta-std tracking-[0.2em] uppercase mb-3"
        >
          {EVENT_CONFIG.format} • {EVENT_CONFIG.location}
        </motion.div>

        <div className="mb-4">
          <AmdavadLogo
            className="h-16 sm:h-20 w-auto object-contain mx-auto drop-shadow-[0_4px_12px_rgba(212,168,83,0.3)]"
            width={240}
            height={82}
            priority
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16 }}
          className="relative isolate w-full max-w-md overflow-hidden rounded-2xl border-2 border-border-gold bg-gradient-to-b from-surface-hero-top/95 to-surface-hero-bottom/80 p-5 shadow-[0_12px_30px_-12px_rgba(249,115,22,0.25)] dark:shadow-[0_16px_38px_-14px_rgba(0,0,0,0.7)]"
        >
          {/* Sidi Saiyyed Ni Jali Architectural Filigree */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute inset-0 flex items-end justify-center px-1 pt-2 pb-1 opacity-[0.22] dark:opacity-[0.24]">
              <SidiSaiyyedJali
                className="w-[106%] max-w-none h-auto"
                strokeColor="#D4A853"
                accentColor="#F97316"
              />
            </div>
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 56% 44% at 50% 34%, color-mix(in oklab, var(--surface-hero-top) 22%, transparent) 0%, transparent 100%)',
              }}
            />
          </div>

          <div className="relative z-10">
            <Typography.H2 className="font-sketch-block font-normal text-ink-primary !text-[clamp(2rem,8.5vw,3rem)] leading-tight mb-2">
              <span className="text-[#F97316] font-grutch-shaded">AMDAVAD</span>{' '}
              HACKS <span className="text-ink-gold">2027</span>
            </Typography.H2>

            <p className="font-averta-std text-base sm:text-lg font-semibold text-ink-secondary mb-4">
              {EVENT_CONFIG.tagline}
            </p>

            <div className="flex flex-col items-center gap-2.5">
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#171717] border-2 border-[#D4A853] shadow-[0_10px_24px_-8px_rgba(249,115,22,0.55)]">
                <span className="w-8 h-8 rounded-lg bg-[#F97316] flex items-center justify-center shrink-0">
                  <Trophy className="size-4 text-white" aria-hidden="true" />
                </span>
                <div className="text-left leading-none">
                  <span className="block font-averta-std text-[10px] font-bold uppercase tracking-[0.16em] text-[#E5BC66] mb-0.5">
                    Prizes Worth Up To
                  </span>
                  <span className="block font-grutch-shaded text-xl sm:text-2xl text-[#FB923C] tracking-wide">
                    <span className="font-averta-std font-extrabold mr-0.5">
                      ₹
                    </span>
                    15+ LAKHS
                  </span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-card border-2 border-border-gold text-ink-primary font-medium text-xs">
                <MapPin className="size-3.5 text-[#F97316] shrink-0" />
                {EVENT_CONFIG.location}
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-tint border border-[#F97316]/40 text-ink-accent font-bold text-xs">
                <Ticket className="size-3.5 text-ink-brand shrink-0" />
                ₹99 / Person (Online Round) • Teams 1–4
              </span>

              <p className="font-averta-std text-[11px] text-ink-secondary mt-1 px-3 py-1.5 rounded-xl bg-surface-hero-top/75 backdrop-blur-[2px] leading-relaxed">
                <strong className="text-ink-accent">Note:</strong> ₹99 is for
                the Online Round. If shortlisted for the Offline Finale, an
                additional{' '}
                <strong className="text-ink-primary">
                  ₹300–₹500 (approx.)
                </strong>{' '}
                applies depending on final costs.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="w-full"
        >
          <HeroButtons />
        </motion.div>
      </div>
    </div>
  );
});

HeroMobile.displayName = 'HeroMobile';
