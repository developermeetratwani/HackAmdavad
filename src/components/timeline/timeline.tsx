'use client';

import React from 'react';
import { useScroll, useTransform } from 'motion/react';

import { TimelineEffect } from '../ui/ timeline-effect';
import TimelineEvents from './timeline-events';

export function Timeline() {
  const ref = React.useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const pathLengthFirst = useTransform(scrollYProgress, [0.16, 0.86], [0, 1], {
    clamp: true,
  });

  return (
    <div
      id="timeline"
      className="mt-20 md:mt-32 mb-24 lg:h-[138vw] xlg:h-[132vw] xl:h-[126vw] relative overflow-x-clip"
      ref={ref}
    >
      <div className="relative z-20">
        <TimelineEvents />
      </div>
      <div className="relative z-0">
        <TimelineEffect
          className="hidden lg:block"
          pathLengths={[pathLengthFirst]}
        />
      </div>
    </div>
  );
}
