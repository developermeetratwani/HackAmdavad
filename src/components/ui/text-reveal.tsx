'use client';

import React, { FC, ReactNode, useRef } from 'react';
import { motion, MotionValue, useScroll, useTransform } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TextRevealProps {
  children: string;
  className?: string;
}

/**
 * Smooth scroll-driven grey-to-orange word reveal for the About section.
 * Transitions each word cleanly from muted grey (#9CA3AF) to vibrant orange (#F97316)
 * as the user scrolls down without empty sticky gaps.
 */
export const TextReveal: FC<TextRevealProps> = ({ children, className }) => {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 88%', 'center 42%'],
  });

  const words = children.split(' ');

  return (
    <div
      ref={targetRef}
      className={cn(
        'flex flex-wrap justify-center gap-x-1.5 gap-y-2 text-center font-averta-std text-base sm:text-lg md:text-xl leading-relaxed font-medium',
        className
      )}
    >
      {words.map((word, i) => {
        const start = (i / words.length) * 0.8;
        const end = Math.min(1, start + 0.25);
        return (
          <Word key={i} progress={scrollYProgress} range={[start, end]}>
            {word}
          </Word>
        );
      })}
    </div>
  );
};

interface WordProps {
  children: ReactNode;
  progress: MotionValue<number>;
  range: [number, number];
}

const Word: FC<WordProps> = ({ children, progress, range }) => {
  const color = useTransform(progress, range, ['#9CA3AF', '#F97316']);
  return (
    <motion.span style={{ color }} className="inline-block">
      {children}
    </motion.span>
  );
};
