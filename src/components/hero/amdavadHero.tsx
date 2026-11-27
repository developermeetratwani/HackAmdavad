'use client';

import React from 'react';
import { motion } from 'motion/react';
import { MapPin, Sparkles, Trophy } from 'lucide-react';

import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import HeroButtons from '@/components/hero/hero-buttons';
import { EVENT_CONFIG } from '@/config/event';
import Typography from '../Typography';

export const AmdavadHero = () => {
  return (
    <div className="relative w-full overflow-hidden pt-20 pb-8 px-[5vw]">
      {/* Warm Orange & Heritage Gold Ambient Glow (GPU-friendly radial gradient) */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(249,115,22,0.18) 0%, rgba(212,168,83,0.14) 45%, rgba(255,249,240,0) 72%)',
        }}
      />

      {/* Sidi Saiyyed Ni Jali Architectural Backdrop */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25">
        <SidiSaiyyedJali
          className="w-[56vw] max-w-[680px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
        />
      </div>

      <div className="relative z-10 flex flex-row items-center justify-between gap-6 max-w-7xl mx-auto">
        {/* Left Architectural Column */}
        <div className="hidden lg:flex flex-col h-[34dvh] justify-between flex-shrink-0">
          <div className="text-[#C2410C] text-center text-xs font-bold font-averta-std leading-5 tracking-[0.25em] uppercase">
            HYBRID
            <br />
            HACKATHON
          </div>
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute top-0 left-[40%] w-8 h-8 border-2 border-[#D4A853] bg-[#F97316]/20" />
            <div className="absolute bottom-0 right-[60%] w-8 h-8 border-2 border-[#F97316] bg-[#D4A853]/30" />
          </div>
        </div>

        {/* Center Hero Composition */}
        <div className="flex-1 flex flex-col items-center text-center mx-auto max-w-4xl">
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
                <span className="text-[#F97316] font-grutch-shaded">HACKS</span>{' '}
                AMDAVAD{' '}
                <span className="text-[#D4A853]">2027</span>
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
                PRIZES WORTH UP TO ₹60,000
              </span>

              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] font-averta-std font-semibold text-sm xl:text-base">
                <MapPin className="size-4 text-[#F97316]" />
                {EVENT_CONFIG.location}
              </span>

              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFEDD5] text-[#C2410C] border border-[#F97316]/40 font-averta-std font-semibold text-xs xl:text-sm">
                <Sparkles className="size-3.5 text-[#D4A853]" />
                Dates &amp; Venue: {EVENT_CONFIG.datesStatus}
              </span>
            </motion.div>
          </div>

          <HeroButtons />
        </div>

        {/* Right Vertical Text Column */}
        <div className="hidden lg:flex items-center justify-center font-averta-std px-2 flex-shrink-0">
          <div className="flex flex-col items-center gap-4">
            {[
              { text: 'THINK', isBold: false },
              { text: 'BUILD', isBold: true },
              { text: 'INNOVATE', isBold: false },
            ].map((item, index) => (
              <div key={index} className="flex flex-col items-center">
                {item.text.split('').map((char, charIndex) => (
                  <div
                    key={charIndex}
                    className={`text-center text-xs leading-snug ${
                      item.isBold
                        ? 'font-bold text-[#F97316]'
                        : 'font-semibold text-[#D4A853]'
                    }`}
                  >
                    {char}
                  </div>
                ))}
              </div>
            ))}
            <div className="w-8 h-8 border-2 border-[#D4A853] bg-[#F97316]/20 mt-2" />
          </div>
        </div>
      </div>
    </div>
  );
};
