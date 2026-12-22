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
    <div className="relative w-full overflow-hidden px-4 pt-4 pb-8">
      {/* Subtle Sidi Saiyyed Jali Backdrop */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20">
        <SidiSaiyyedJali
          className="w-[88vw] max-w-[380px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-[#C2410C] text-xs font-bold font-averta-std tracking-[0.22em] uppercase mb-3"
        >
          {EVENT_CONFIG.format} • {EVENT_CONFIG.location}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-4"
        >
          <AmdavadLogo
            className="h-16 sm:h-20 w-auto object-contain mx-auto drop-shadow-[0_4px_12px_rgba(212,168,83,0.3)]"
            width={240}
            height={82}
            priority
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-md rounded-2xl border-2 border-[#D4A853] bg-gradient-to-b from-[#FFF9F0]/95 to-[#FFEDD5]/60 p-5 shadow-[0_12px_30px_-12px_rgba(249,115,22,0.25)]"
        >
          <Typography.H2 className="font-sketch-block font-normal text-[#171717] !text-[clamp(2rem,8.5vw,3rem)] leading-tight mb-2">
            <span className="text-[#F97316] font-grutch-shaded">AMDAVAD</span>{' '}
            HACKS <span className="text-[#D4A853]">2027</span>
          </Typography.H2>

          <p className="font-averta-std text-base sm:text-lg font-semibold text-[#524a40] mb-4">
            {EVENT_CONFIG.tagline}
          </p>

          <div className="flex flex-col items-center gap-2.5">
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white border border-[#D4A853] font-bold text-xs sm:text-sm tracking-wide"
            >
              <Trophy className="size-4" />
              PRIZES WORTH UP TO ₹15+ LAKHS
            </motion.span>

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border-2 border-[#D4A853] text-[#171717] font-medium text-xs"
            >
              <MapPin className="size-3.5 text-[#F97316]" />
              {EVENT_CONFIG.location}
            </motion.span>

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFEDD5] border border-[#F97316]/35 text-[#C2410C] font-bold text-xs"
            >
              <Ticket className="size-3.5 text-[#F97316]" />
              ₹99 / Person (Online Round) • Teams 1–4
            </motion.span>

            <p className="font-averta-std text-[11px] text-[#524a40] mt-1 leading-relaxed">
              <strong className="text-[#C2410C]">Note:</strong> ₹99 is for the
              Online Round. If shortlisted for the Offline Finale, an additional{' '}
              <strong className="text-[#171717]">₹300–₹500 (approx.)</strong>{' '}
              applies depending on final costs.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45 }}
          className="w-full"
        >
          <HeroButtons />
        </motion.div>
      </div>
    </div>
  );
});

HeroMobile.displayName = 'HeroMobile';
