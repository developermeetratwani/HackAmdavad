'use client';

import React from 'react';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { usePrizePool } from '@/components/providers/prize-pool-provider';
import { formatPrizePoolInr } from '@/lib/prize-pool';

const BASE_HIGHLIGHTS = [
  { label: 'Problem Statements Soon', featured: false },
  { label: 'Round 1 · Online Qualifier', featured: false },
  { label: 'Round 2 · Onsite Grand Finale', featured: false },
  { label: 'Solo & Teams (1–4)', featured: false },
  { label: '₹99 / Builder', featured: false },
  { label: 'Verified Certificates & Swag', featured: false },
];

/**
 * High-contrast architectural ticker strip anchoring the hero section.
 */
export default function Clouds() {
  const { prizePoolLabel } = usePrizePool();
  const HIGHLIGHTS = [
    {
      label: `${formatPrizePoolInr(prizePoolLabel)} Prize Pool`,
      featured: true,
    },
    ...BASE_HIGHLIGHTS,
  ];
  return (
    <div className="relative z-20 w-full mt-8 lg:mt-10 overflow-hidden">
      <div
        className="bg-[#12100E] border-y-2 border-[#D4A853]/70 py-3.5 overflow-hidden"
        aria-label="Event highlights"
      >
        <div className="flex w-max items-center gap-10 ah-marquee-track">
          {[...HIGHLIGHTS, ...HIGHLIGHTS].map((item, idx) => (
            <div
              key={`${item.label}-${idx}`}
              aria-hidden={idx >= HIGHLIGHTS.length}
              className="flex items-center gap-3 whitespace-nowrap"
            >
              <span
                className={`font-averta-std text-sm uppercase tracking-[0.16em] ${
                  item.featured
                    ? 'px-2.5 py-0.5 rounded-full bg-[#F97316]/20 border border-[#F97316] text-[#FDE68A] font-black'
                    : 'text-[#F7F0E4] font-bold'
                }`}
              >
                {item.label}
              </span>
              <span className="ml-4 text-[#D4A853] text-xs" aria-hidden="true">
                ◆
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface-page">
        <GujaratiPattern className="w-full h-6 opacity-75" />
      </div>
    </div>
  );
}
