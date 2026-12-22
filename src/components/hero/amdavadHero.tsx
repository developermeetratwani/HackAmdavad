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
    <div className="relative w-full overflow-hidden pt-20 pb-8 px-[5vw]">
      {/* Sidi Saiyyed Ni Jali Architectural Backdrop */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25">
        <SidiSaiyyedJali
          className="w-[56vw] max-w-[680px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center max-w-5xl mx-auto">
        {/* Center Hero Composition */}
        <div className="w-full flex flex-col items-center text-center mx-auto max-w-4xl">
          {/* Uploaded Brand Logo */}
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mb-3"
          >
            <AmdavadLogo
              className="h-20 xl:h-24 w-auto object-contain mx-auto drop-shadow-[0_6px_16px_rgba(212,168,83,0.35)]"
              width={320}
              height={110}
              priority
            />
          </motion.div>

          {/* Architectural Blueprint Frame with Orange & Gold Trim */}
          <div className="relative w-full py-6 px-6 border-2 border-[#D4A853] rounded-2xl bg-gradient-to-b from-[#FFF9F0]/95 via-[#FFF9F0]/90 to-[#FFEDD5]/55 shadow-[0_14px_45px_-14px_rgba(249,115,22,0.28)]">
            {/* Corner Sandstone & Orange Diamond Accents */}
            <span className="absolute -top-2 -left-2 w-3.5 h-3.5 bg-[#F97316] border border-[#171717] rotate-45" />
            <span className="absolute -top-2 -right-2 w-3.5 h-3.5 bg-[#F97316] border border-[#171717] rotate-45" />
            <span className="absolute -bottom-2 -left-2 w-3.5 h-3.5 bg-[#D4A853] border border-[#171717] rotate-45" />
            <span className="absolute -bottom-2 -right-2 w-3.5 h-3.5 bg-[#D4A853] border border-[#171717] rotate-45" />

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
            >
              <Typography.Display className="font-sketch-block font-normal tracking-tight text-[#171717] !text-[clamp(2.6rem,5.2vw,4.8rem)] leading-[1.05] mb-2">
                <span className="text-[#F97316] font-grutch-shaded">
                  AMDAVAD
                </span>{' '}
                HACKS <span className="text-[#D4A853]">2027</span>
              </Typography.Display>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.25 }}
              className="font-averta-std text-lg xl:text-2xl font-semibold text-[#524a40] tracking-wide mb-4"
            >
              {EVENT_CONFIG.tagline}
            </motion.p>

            {/* Key Badges: Prize Pool & Location */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="flex flex-wrap items-center justify-center gap-3 mb-2"
            >
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white border border-[#D4A853] font-averta-std font-bold text-sm xl:text-base tracking-wide shadow-sm">
                <Trophy className="size-4 text-[#FFF9F0]" />
                PRIZES WORTH UP TO ₹15+ LAKHS
              </span>

              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] font-averta-std font-semibold text-sm xl:text-base">
                <MapPin className="size-4 text-[#F97316]" />
                {EVENT_CONFIG.location}
              </span>

              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFEDD5] text-[#C2410C] border border-[#F97316]/40 font-averta-std font-bold text-xs xl:text-sm">
                <Ticket className="size-4 text-[#F97316]" />
                ₹99 / Person (Online Round) • Solo &amp; Teams (1–4)
              </span>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.42 }}
              className="font-averta-std text-xs xl:text-[13px] text-[#524a40] mt-2.5 max-w-2xl mx-auto leading-relaxed"
            >
              <strong className="text-[#C2410C]">Fee Note:</strong> ₹99 covers
              the Online Qualifier round. Teams shortlisted for the Offline
              Grand Finale pay an additional{' '}
              <strong className="text-[#171717]">₹300–₹500 (approx.)</strong>{' '}
              depending on final event costs.
            </motion.p>
          </div>

          <HeroButtons />
        </div>
      </div>
    </div>
  );
};
