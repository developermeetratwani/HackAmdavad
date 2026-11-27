'use client';

import React from 'react';
import { MapPin, Sparkles, Trophy } from 'lucide-react';

import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import { EVENT_CONFIG } from '@/config/event';
import Typography from '../Typography';
import HeroButtons from './hero-buttons';

export const HeroMobile = React.memo(() => {
  return (
    <div className="relative w-full overflow-hidden px-4 pt-6 pb-8">
      {/* Subtle Sidi Saiyyed Jali Backdrop */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20">
        <SidiSaiyyedJali
          className="w-[88vw] max-w-[380px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="text-[#C2410C] text-xs font-bold font-averta-std tracking-[0.22em] uppercase mb-3">
          {EVENT_CONFIG.format} • {EVENT_CONFIG.location}
        </div>

        <AmdavadLogo
          className="h-16 sm:h-20 w-auto object-contain mx-auto mb-4 drop-shadow-[0_4px_12px_rgba(212,168,83,0.3)]"
          width={240}
          height={82}
          priority
        />

        <div className="w-full max-w-md rounded-2xl border-2 border-[#D4A853] bg-gradient-to-b from-[#FFF9F0]/95 to-[#FFEDD5]/60 p-5 shadow-[0_12px_30px_-12px_rgba(249,115,22,0.25)]">
          <Typography.H1 className="font-sketch-block font-normal text-[#171717] !text-[clamp(2rem,8.5vw,3rem)] leading-tight mb-2">
            <span className="text-[#F97316] font-grutch-shaded">HACKS</span>{' '}
            AMDAVAD{' '}
            <span className="text-[#D4A853]">2027</span>
          </Typography.H1>

          <p className="font-averta-std text-base sm:text-lg font-semibold text-[#524a40] mb-4">
            {EVENT_CONFIG.tagline}
          </p>

          <div className="flex flex-col items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white border border-[#D4A853] font-bold text-xs sm:text-sm tracking-wide">
              <Trophy className="size-4" />
              PRIZES WORTH UP TO ₹60,000
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border-2 border-[#D4A853] text-[#171717] font-medium text-xs">
              <MapPin className="size-3.5 text-[#F97316]" />
              {EVENT_CONFIG.location}
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFEDD5] border border-[#F97316]/35 text-[#C2410C] font-medium text-xs">
              <Sparkles className="size-3.5 text-[#D4A853]" />
              Dates &amp; Venue: {EVENT_CONFIG.datesStatus}
            </span>
          </div>
        </div>

        <HeroButtons />
      </div>
    </div>
  );
});

HeroMobile.displayName = 'HeroMobile';
