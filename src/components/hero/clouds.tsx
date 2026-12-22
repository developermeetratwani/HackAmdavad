'use client';

import React from 'react';
import { Award, Cpu, Globe, MapPin, Ticket, Trophy, Users } from 'lucide-react';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';

const HIGHLIGHTS = [
  { icon: Trophy, label: '₹15+ Lakhs Prize Pool' },
  { icon: Cpu, label: '8 Innovation Tracks' },
  { icon: Globe, label: 'Round 1 · Online Qualifier' },
  { icon: MapPin, label: 'Round 2 · Onsite Grand Finale' },
  { icon: Users, label: 'Solo & Teams (1–4)' },
  { icon: Ticket, label: '₹99 / Builder' },
  { icon: Award, label: 'Verified Certificates & Swag' },
];

/**
 * Clean, high-contrast architectural ticker strip replacing the old skyline SVG.
 */
export default function Clouds() {
  return (
    <div className="relative z-30 w-full mt-8 lg:mt-12 overflow-hidden">
      <div className="bg-[#171717] border-y-2 border-[#D4A853]/70 py-4 overflow-hidden">
        <div className="flex w-max items-center gap-10 animate-[ah-marquee_28s_linear_infinite]">
          {[...HIGHLIGHTS, ...HIGHLIGHTS].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={`${item.label}-${idx}`}
                className="flex items-center gap-3 whitespace-nowrap"
              >
                <span className="w-7 h-7 rounded-full bg-[#F97316]/20 border border-[#D4A853]/50 flex items-center justify-center text-[#F97316]">
                  <Icon className="size-3.5" />
                </span>
                <span className="font-averta-std text-sm font-bold uppercase tracking-[0.16em] text-[#FFF9F0]">
                  {item.label}
                </span>
                <span className="ml-4 text-[#D4A853] text-xs">◆</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-[#FFF9F0] dark:bg-[#141210]">
        <GujaratiPattern className="w-full h-6 opacity-70" />
      </div>
    </div>
  );
}
