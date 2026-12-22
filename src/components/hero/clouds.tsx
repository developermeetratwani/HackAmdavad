'use client';

import React from 'react';
import {
  Award,
  Globe,
  MapPin,
  Sparkles,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';

const HIGHLIGHTS = [
  { icon: Trophy, label: '₹15+ Lakhs Prize Pool', featured: true },
  { icon: Sparkles, label: 'Problem Statements Soon', featured: false },
  { icon: Globe, label: 'Round 1 · Online Qualifier', featured: false },
  { icon: MapPin, label: 'Round 2 · Onsite Grand Finale', featured: false },
  { icon: Users, label: 'Solo & Teams (1–4)', featured: false },
  { icon: Ticket, label: '₹99 / Builder', featured: false },
  { icon: Award, label: 'Verified Certificates & Swag', featured: false },
];

/**
 * High-contrast architectural ticker strip anchoring the hero section.
 */
export default function Clouds() {
  return (
    <div className="relative z-20 w-full mt-8 lg:mt-10 overflow-hidden">
      <div
        className="bg-[#12100E] border-y-2 border-[#D4A853]/70 py-3.5 overflow-hidden"
        aria-label="Event highlights"
      >
        <div className="flex w-max items-center gap-10 ah-marquee-track">
          {[...HIGHLIGHTS, ...HIGHLIGHTS].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={`${item.label}-${idx}`}
                aria-hidden={idx >= HIGHLIGHTS.length}
                className="flex items-center gap-3 whitespace-nowrap"
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                    item.featured
                      ? 'bg-[#F97316] border-[#FDE68A] text-white'
                      : 'bg-[#F97316]/20 border-[#D4A853]/55 text-[#FB923C]'
                  }`}
                >
                  <Icon className="size-3.5" />
                </span>
                <span
                  className={`font-averta-std text-sm uppercase tracking-[0.16em] ${
                    item.featured
                      ? 'px-2.5 py-0.5 rounded-full bg-[#F97316]/20 border border-[#F97316] text-[#FDE68A] font-black'
                      : 'text-[#F7F0E4] font-bold'
                  }`}
                >
                  {item.label}
                </span>
                <span
                  className="ml-4 text-[#D4A853] text-xs"
                  aria-hidden="true"
                >
                  ◆
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-surface-page">
        <GujaratiPattern className="w-full h-6 opacity-75" />
      </div>
    </div>
  );
}
