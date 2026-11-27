'use client';

import React from 'react';
import { useScroll, useTransform } from 'motion/react';

import { TimelineEffect } from '../ui/ timeline-effect';
import { MobileTimeline } from './mobile-timeline';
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
    <div id="timeline" className="mt-16 md:mt-32 mb-20 md:mb-24 relative overflow-x-clip">
      {/* Mobile Animated Timeline (Viewports below LG) */}
      <div className="block lg:hidden">
        <MobileTimeline />
      </div>

      {/* Desktop Winding Animated Timeline (Viewports LG and above) */}
      <div
        ref={ref}
        className="hidden lg:block lg:h-[138vw] xlg:h-[132vw] xl:h-[126vw] relative"
      >
        <div className="relative z-20">
          <TimelineEvents />
        </div>
        <div className="relative z-0">
          <TimelineEffect
            className="block"
            pathLengths={[pathLengthFirst]}
          />
        </div>
      </div>
    </div>
  );
}
