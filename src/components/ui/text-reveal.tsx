'use client';

import React, { FC, useMemo, useRef } from 'react';
import { motion, MotionValue, useScroll, useTransform } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TextRevealProps {
  children: string;
  className?: string;
}

const RevealWord: FC<{
  word: string;
  range: [number, number];
  progress: MotionValue<number>;
}> = ({ word, range, progress }) => {
  const opacity = useTransform(progress, range, [0, 1]);

  return (
    <span className="relative inline-block mr-[0.26em]">
      <span aria-hidden="true" className="text-ink-muted/45">
        {word}
      </span>
      <motion.span
        aria-hidden="true"
        style={{ opacity }}
        className="absolute inset-0 text-ink-accent will-change-[opacity]"
      >
        {word}
      </motion.span>
    </span>
  );
};

/**
 * GPU-composited scroll-driven word highlight (zero React re-renders per scroll frame).
 */
export const TextReveal: FC<TextRevealProps> = ({ children, className }) => {
  const targetRef = useRef<HTMLParagraphElement | null>(null);
  const words = useMemo(
    () => children.split(/\s+/).filter(Boolean),
    [children]
  );

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 86%', 'end 48%'],
  });

  return (
    <p
      ref={targetRef}
      className={cn(
        'text-center font-averta-std text-base sm:text-lg md:text-xl leading-relaxed font-semibold',
        className
      )}
    >
      <span className="sr-only">{children}</span>
      {words.map((word, idx) => {
        const start = idx / Math.max(1, words.length);
        const end = Math.min(1, start + 1.25 / Math.max(1, words.length));
        return (
          <RevealWord
            key={`${idx}-${word}`}
            word={word}
            range={[start, end]}
            progress={scrollYProgress}
          />
        );
      })}
    </p>
  );
};
