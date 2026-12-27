'use client';

import React from 'react';
import { usePrizePool } from '@/components/providers/prize-pool-provider';
import {
  formatPrizePoolInr,
  isPrizePoolToken,
  splitPrizePoolText,
} from '@/lib/prize-pool';

/**
 * Highlights mentions of the dynamic prize pool (replacing legacy "₹15+ Lakhs"
 * tokens with the value configured in /maxcheco) across light and dark themes.
 */
export function HighlightPrizeText({ text }: { text: string }) {
  const { prizePoolLabel } = usePrizePool();
  const formattedPrize = formatPrizePoolInr(prizePoolLabel);
  const parts = splitPrizePoolText(text);
  if (parts.length === 1) return <>{text}</>;

  return (
    <>
      {parts.map((part, idx) =>
        isPrizePoolToken(part) ? (
          <strong
            key={idx}
            className="inline-block px-2 py-0.5 mx-0.5 rounded-md bg-surface-tint border border-[#F97316]/60 text-ink-accent font-extrabold tracking-tight shadow-xs whitespace-nowrap"
          >
            {formattedPrize}
          </strong>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
