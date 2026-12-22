import React, { memo, useMemo } from 'react';
import ScrollVelocity from '../testimonials/scrollvelocity';

interface MarqueeItem {
  text: string;
  velocity: number;
  className?: string;
  wrapperClassName?: string;
}

const marqueeItems: MarqueeItem[] = [
  {
    text: 'where heritage meets innovation',
    velocity: -75,
    className: 'flex items-center h-14',
    wrapperClassName:
      'w-full bg-[#141210] text-[#F7F0E4] border-y border-[#D4A853]/45 relative z-10',
  },
  {
    text: 'from amdavad to the world',
    velocity: 75,
    className: 'flex items-center h-14',
    wrapperClassName:
      'absolute top-1/2 -translate-y-1/2 -left-6 -rotate-[3.5deg] lg:-rotate-[2.5deg] bg-[#F97316] text-white border-y-2 border-[#141210] w-[112%] shadow-lg',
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

const MarqueeContent = memo(({ text }: { text: string }) => (
  <div className="flex items-center">
    <JaliEmblem />
    <span className="ml-4 2xl:ml-6 uppercase font-bold font-averta-std text-base sm:text-lg lg:text-xl py-2.5 inline-block tracking-[0.14em]">
      {text}
    </span>
  </div>
));

MarqueeContent.displayName = 'MarqueeContent';

const MarqueeStrip = memo(
  ({ item, index }: { item: MarqueeItem; index: number }) => {
    const texts = useMemo(
      () => [<MarqueeContent key={`${item.text}-${index}`} text={item.text} />],
      [item.text, index]
    );

    return (
      <div className={item.wrapperClassName}>
        <ScrollVelocity
          texts={texts}
          velocity={item.velocity}
          className={item.className}
        />
      </div>
    );
  }
);

MarqueeStrip.displayName = 'MarqueeStrip';

const ScrollMarquee = memo(() => {
  return (
    <div
      aria-hidden="true"
      className="relative w-full overflow-x-clip overflow-y-hidden py-12 md:py-16 select-none"
    >
      {marqueeItems.map((item, index) => (
        <MarqueeStrip key={item.text} item={item} index={index} />
      ))}
    </div>
  );
});

ScrollMarquee.displayName = 'ScrollMarquee';

export default ScrollMarquee;
