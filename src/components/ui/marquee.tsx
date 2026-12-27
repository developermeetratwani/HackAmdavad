import React, { memo } from 'react';

interface MarqueeItem {
  text: string;
  direction: 'left' | 'right';
  durationSec: number;
  className: string;
  wrapperClassName: string;
}

const marqueeItems: MarqueeItem[] = [
  {
    text: 'where heritage meets innovation',
    direction: 'left',
    durationSec: 28,
    className: 'flex items-center h-14',
    wrapperClassName:
      'w-full bg-[#141210] text-[#F7F0E4] border-y border-[#D4A853]/45 relative z-10 overflow-hidden',
  },
  {
    text: 'from amdavad to the world',
    direction: 'right',
    durationSec: 26,
    className: 'flex items-center h-14',
    wrapperClassName:
      'absolute top-1/2 -translate-y-1/2 -left-6 -rotate-[3.5deg] lg:-rotate-[2.5deg] bg-[#F97316] text-white border-y-2 border-[#141210] w-[112%] shadow-lg overflow-hidden',
  },
];

const JaliEmblem = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-6 w-6 ml-4 2xl:ml-6 inline-block shrink-0"
    aria-hidden="true"
  >
    <polygon
      points="16,2 30,16 16,30 2,16"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
    />
    <circle cx="16" cy="16" r="5" fill="currentColor" />
  </svg>
);

const MarqueePhrase = memo(({ text }: { text: string }) => (
  <span className="inline-flex items-center shrink-0">
    <JaliEmblem />
    <span className="ml-4 2xl:ml-6 uppercase font-bold font-averta-std text-base sm:text-lg lg:text-xl py-2.5 inline-block tracking-[0.14em] whitespace-nowrap">
      {text}
    </span>
  </span>
));

MarqueePhrase.displayName = 'MarqueePhrase';

const MarqueeStrip = memo(({ item }: { item: MarqueeItem }) => {
  const animClass =
    item.direction === 'left' ? 'ah-marquee-left' : 'ah-marquee-right';
  return (
    <div className={item.wrapperClassName}>
      <div
        className={`flex w-max ${item.className} ${animClass}`}
        style={{ animationDuration: `${item.durationSec}s` }}
      >
        <div className="flex shrink-0">
          <MarqueePhrase text={item.text} />
          <MarqueePhrase text={item.text} />
          <MarqueePhrase text={item.text} />
          <MarqueePhrase text={item.text} />
        </div>
        <div className="flex shrink-0" aria-hidden="true">
          <MarqueePhrase text={item.text} />
          <MarqueePhrase text={item.text} />
          <MarqueePhrase text={item.text} />
          <MarqueePhrase text={item.text} />
        </div>
      </div>
    </div>
  );
});

MarqueeStrip.displayName = 'MarqueeStrip';

const ScrollMarquee = memo(() => {
  return (
    <div
      aria-hidden="true"
      className="relative w-full overflow-x-clip overflow-y-hidden py-12 md:py-16 select-none"
    >
      {marqueeItems.map((item) => (
        <MarqueeStrip key={item.text} item={item} />
      ))}
    </div>
  );
});

ScrollMarquee.displayName = 'ScrollMarquee';

export default ScrollMarquee;
