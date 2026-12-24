'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { cn } from '@/lib/utils';

function Event({
  eventNumber,
  title,
  duration,
  description,
  className,
}: {
  className?: string | undefined;
  eventNumber: number;
  title: string;
  duration: string;
  description: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 60%', 'end 60%'],
  });

  const color = useTransform(scrollYProgress, [0, 0.4], ['#D4A853', '#171717']);

  const [isLgScreen, setIsLgScreen] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsLgScreen(window.innerWidth >= 864);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);

    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  return (
    <div
      ref={ref}
      data-timeline-card={eventNumber}
      className={cn(
        'relative z-20 flex lg:flex-row w-full max-w-[380px] sm:max-w-[540px] lg:max-w-[440px] xlg:max-w-[560px] xl:max-w-[620px] 2xl:max-w-[680px] items-start bg-[#FFF9F0]/95 rounded-2xl p-3 sm:p-4',
        isLgScreen ? className : undefined
      )}
    >
      <div className="sm:self-start shrink-0">
        <motion.span
          aria-hidden="true"
          style={{ color }}
          className="block font-sketch-block font-normal text-[64px] sm:text-[90px] md:text-[110px] lg:text-[120px] xlg:text-[160px] xl:text-[180px] 2xl:text-[210px] leading-[110%] tracking-[4px]"
        >
          {eventNumber}
        </motion.span>
      </div>
      <div className="lg:py-4 px-3 sm:px-5 flex flex-col">
        <h3 className="font-averta-std text-[#F97316] leading-tight pt-2 lg:pt-0 font-bold text-lg sm:text-xl lg:text-2xl xlg:text-3xl">
          {title}
        </h3>

        <div className="h-[3px] w-44 sm:w-64 bg-gradient-to-r from-[#F97316] via-[#D4A853] to-transparent rounded-full my-2" />

        <div className="mt-1">
          <p className="font-averta-std text-sm sm:text-base font-bold text-[#C2410C] leading-snug mb-1">
            {duration}
          </p>
          <p className="font-averta-std text-sm sm:text-base font-normal text-[#524a40] leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}

export default Event;
