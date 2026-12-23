'use client';

import React, { FC, useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TextRevealProps {
  children: string;
  className?: string;
}

/**
 * Scroll-driven progressive highlight with a blinking typing caret cursor
 * that moves across words as the user scrolls down.
 */
export const TextReveal: FC<TextRevealProps> = ({ children, className }) => {
  const targetRef = useRef<HTMLParagraphElement | null>(null);
  const words = children.split(' ');
  const [activeCount, setActiveCount] = useState(0);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 86%', 'end 48%'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const count = Math.round(clamped * words.length);
    setActiveCount((prev) => (prev === count ? prev : count));
  });

  const caret = (
    <span
      aria-hidden="true"
      className="inline-block w-[3px] h-[1.12em] rounded-full bg-[#F97316] shadow-[0_0_10px_rgba(249,115,22,0.8)] align-[-0.18em] ml-0.5 ah-caret-blink"
    />
  );

  return (
    <p
      ref={targetRef}
      className={cn(
        'text-center font-averta-std text-base sm:text-lg md:text-xl leading-relaxed font-semibold',
        className
      )}
    >
      {activeCount === 0 && caret}
      {words.map((word, i) => {
        const isHighlighted = i < activeCount;
        const isCursorHere = i === activeCount - 1;

        return (
          <React.Fragment key={i}>
            <span
              className={cn(
                'transition-colors duration-150',
                isHighlighted
                  ? 'text-ink-accent font-bold'
                  : 'text-ink-muted/75 font-medium'
              )}
            >
              {word}
            </span>
            {isCursorHere && caret}
            {i < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        );
      })}
    </p>
  );
};
