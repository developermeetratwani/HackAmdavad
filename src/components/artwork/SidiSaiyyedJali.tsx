'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface SidiSaiyyedJaliProps {
  className?: string;
  strokeColor?: string;
  accentColor?: string;
  animate?: boolean;
  decorative?: boolean;
  style?: React.CSSProperties;
}

const JALI_MASK_URL = "url('/sidi-saiyyed-jali.webp')";

/**
 * Exact architectural filigree of Ahmedabad's iconic Sidi Saiyyed Ni Jali
 * (Tree of Life stone latticework arch, lotus finial, and sill plinth),
 * rendered as a GPU-composited alpha mask filled with a recolored theme gradient.
 */
export const SidiSaiyyedJali: React.FC<SidiSaiyyedJaliProps> = ({
  className = 'w-64',
  strokeColor = '#D4A853',
  accentColor = '#F97316',
  animate = true,
  decorative = true,
  style,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animate && !prefersReducedMotion;

  const maskStyle: React.CSSProperties = {
    background: `linear-gradient(to top, ${strokeColor} 0%, ${accentColor} 100%)`,
    WebkitMaskImage: JALI_MASK_URL,
    maskImage: JALI_MASK_URL,
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
    WebkitMaskPosition: 'center bottom',
    maskPosition: 'center bottom',
    WebkitMaskSize: 'contain',
    maskSize: 'contain',
    ...style,
  };

  const hasCustomSize = Boolean(style?.maskSize || style?.WebkitMaskSize);

  return (
    <motion.div
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={
        decorative ? undefined : 'Sidi Saiyyed Ni Jali Tree of Life latticework'
      }
      className={`${hasCustomSize ? '' : 'aspect-[1040/708] '}shrink-0 select-none ${className}`}
      style={maskStyle}
      initial={shouldAnimate ? { opacity: 0, scale: 0.98 } : undefined}
      animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
      transition={
        shouldAnimate ? { duration: 0.9, ease: [0.22, 1, 0.36, 1] } : undefined
      }
    />
  );
};
