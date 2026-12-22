'use client';

import React from 'react';
import { motion, MotionValue, useTransform } from 'motion/react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

const transition = {
  duration: 0,
  ease: 'linear' as const,
};

export const TimelineEffect = ({
  pathLengths,
  className,
}: {
  pathLengths: MotionValue[];
  className?: string;
}) => {
  const [pathElement, setPathElement] = React.useState<SVGPathElement | null>(
    null
  );

  const pathProgress = useTransform(pathLengths[0], [0, 1], [0, 1], {
    clamp: true,
  });

  const getPointAtLength = (progress: number) => {
    if (!pathElement) return { x: 9, y: 4 };
    const pathLength = pathElement.getTotalLength();
    const clamped = Math.max(0, Math.min(1, progress));
    return pathElement.getPointAtLength(pathLength * clamped);
  };

  const tipX = useTransform(pathProgress, (progress) => {
    return getPointAtLength(progress).x;
  });

  const tipY = useTransform(pathProgress, (progress) => {
    return getPointAtLength(progress).y;
  });

  const pathD =
    'M9.00101 3.99977C9.00101 3.99977 -15.1548 65.4995 50.5004 133.499C116.155 201.499 229.557 204.076 294.5 296.499C352.121 378.502 348.348 441.21 440.5 511.999C550.5 596.499 710.501 479.853 862.001 535.003C985.501 579.959 1090 790 1120 960C1145 1095 880 1205 560 1295';

  return (
    <div
      className={cn(
        'relative mx-20 lg:top-28 xlg:top-32 xl:top-36 2xl:top-44 xl:mx-40 pointer-events-none',
        className
      )}
    >
      <svg
        width="1189"
        height="1340"
        viewBox="-25 -25 1240 1380"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -left-5 xl:-left-8 h-auto w-full"
      >
        {/* Dashed guide path spanning all 5 milestones */}
        <path
          d={pathD}
          stroke="#E8D5B5"
          strokeWidth="7.9875"
          strokeLinecap="round"
          strokeDasharray="15.98 15.98"
          fill="none"
        />

        {/* Animated path */}
        <motion.path
          ref={setPathElement}
          d={pathD}
          stroke="url(#hacksAmdavadPathGrad)"
          strokeWidth="7.9875"
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          style={{ pathLength: pathProgress }}
          transition={transition}
        />

        {/* Moving Logo Emblem along the animated path */}
        <motion.g
          style={{
            x: tipX,
            y: tipY,
            transformOrigin: 'center',
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: 1,
            opacity: 1,
            transition: { delay: 0.2, duration: 0.3 },
          }}
        >
          <circle
            cx="0"
            cy="0"
            r="38"
            fill="#FFF9F0"
            stroke="#D4A853"
            strokeWidth="3"
          />
          <foreignObject x="-32" y="-32" width="64" height="64">
            <Image
              src="/amdavad-logo.webp"
              alt="Amdavad Hacks Marker"
              width={64}
              height={64}
              className="rounded-full object-contain w-16 h-16"
              loading="lazy"
            />
          </foreignObject>
        </motion.g>

        <defs>
          <linearGradient
            id="hacksAmdavadPathGrad"
            x1="10"
            y1="4"
            x2="560"
            y2="1295"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#D4A853" />
            <stop offset="50%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#171717" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
