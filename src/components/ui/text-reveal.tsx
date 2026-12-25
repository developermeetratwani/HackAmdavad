'use client';

import React, { FC, useMemo, useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TextRevealProps {
  children: string;
  className?: string;
}

interface IndexedWord {
  chars: Array<{ char: string; index: number }>;
  spaceIndex: number | null;
}

/**
 * Scroll-driven progressive letter-by-letter highlight with a zero-width
 * blinking caret cursor so lines never jitter or shift horizontally.
 */
export const TextReveal: FC<TextRevealProps> = ({ children, className }) => {
  const targetRef = useRef<HTMLParagraphElement | null>(null);

  const { words, totalChars } = useMemo(() => {
    const rawWords = children.split(' ');
    const list: IndexedWord[] = [];
    let cursor = 0;

    for (let w = 0; w < rawWords.length; w++) {
      const chars: Array<{ char: string; index: number }> = [];
      for (const ch of Array.from(rawWords[w])) {
        chars.push({ char: ch, index: cursor++ });
      }
      const spaceIndex = w < rawWords.length - 1 ? cursor++ : null;
      list.push({ chars, spaceIndex });
    }

    return { words: list, totalChars: cursor };
  }, [children]);

  const [activeCount, setActiveCount] = useState(0);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 86%', 'end 48%'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const count = Math.round(clamped * totalChars);
    setActiveCount((prev) => (prev === count ? prev : count));
  });

  const caret = (
    <span
      aria-hidden="true"
      className="relative inline-block w-0 h-0 align-baseline"
    >
      <span className="pointer-events-none absolute -bottom-[0.16em] -left-[1px] w-[2.5px] h-[1.12em] rounded-full bg-[#F97316] shadow-[0_0_10px_rgba(249,115,22,0.8)] ah-caret-blink" />
    </span>
  );

  return (
    <p
      ref={targetRef}
      className={cn(
        'text-center font-averta-std text-base sm:text-lg md:text-xl leading-relaxed font-semibold',
        className
      )}
    >
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {activeCount === 0 && caret}
        {words.map((word, wIdx) => (
          <React.Fragment key={wIdx}>
            <span className="whitespace-nowrap">
              {word.chars.map(({ char, index }) => {
                const isHighlighted = index < activeCount;
                const isCursorHere = index === activeCount - 1;
                return (
                  <React.Fragment key={index}>
                    <span
                      className={cn(
                        'transition-colors duration-100',
                        isHighlighted ? 'text-ink-accent' : 'text-ink-muted/70'
                      )}
                    >
                      {char}
                    </span>
                    {isCursorHere && caret}
                  </React.Fragment>
                );
              })}
            </span>
            {word.spaceIndex !== null && (
              <> {word.spaceIndex === activeCount - 1 && caret}</>
            )}
          </React.Fragment>
        ))}
      </span>
    </p>
  );
};
