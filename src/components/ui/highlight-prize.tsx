import React from 'react';

const PRIZE_PATTERN = /(₹\s*15\+\s*Lakhs?)/gi;

/**
 * Highlights mentions of "₹15+ Lakhs" inline so the prize pool stands out clearly
 * across both light and dark themes.
 */
export function HighlightPrizeText({ text }: { text: string }) {
  const parts = text.split(PRIZE_PATTERN);
  if (parts.length === 1) return <>{text}</>;

  return (
    <>
      {parts.map((part, idx) =>
        /^₹\s*15\+\s*Lakhs?$/i.test(part) ? (
          <strong
            key={idx}
            className="inline-block px-2 py-0.5 mx-0.5 rounded-md bg-surface-tint border border-[#F97316]/60 text-ink-accent font-extrabold tracking-tight shadow-xs whitespace-nowrap"
          >
            {part}
          </strong>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
