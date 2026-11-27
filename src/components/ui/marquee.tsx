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
    velocity: -90,
    className: 'flex items-center h-16',
    wrapperClassName:
      'w-full bg-[#171717] text-[#FFF9F0] border-y border-[#D4A853]/40 relative z-10',
  },
  {
    text: 'from amdavad to the world',
    velocity: 90,
    className: 'flex items-center h-16',
    wrapperClassName:
      'absolute top-1/2 -translate-y-1/2 -left-5 -rotate-[5deg] lg:-rotate-[4deg] bg-[#F97316] text-white border-y-2 border-[#171717] w-[110%] shadow-md',
  },
];

const JaliEmblem = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-7 w-7 ml-4 2xl:ml-6 inline-block shrink-0"
    aria-hidden="true"
  >
    <polygon
      points="16,2 30,16 16,30 2,16"
      stroke="#D4A853"
      strokeWidth="2"
      fill="none"
    />
    <circle cx="16" cy="16" r="5" fill="#D4A853" />
  </svg>
);

const MarqueeContent = memo(({ text }: { text: string }) => (
  <div className="flex items-center">
    <JaliEmblem />
    <span className="ml-4 2xl:ml-6 uppercase font-bold font-averta-std text-lg lg:text-2xl py-3 inline-block tracking-wider">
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
    <div className="relative w-full overflow-hidden py-16 md:py-20">
      {marqueeItems.map((item, index) => (
        <MarqueeStrip key={item.text} item={item} index={index} />
      ))}
    </div>
  );
});

ScrollMarquee.displayName = 'ScrollMarquee';

export default ScrollMarquee;
