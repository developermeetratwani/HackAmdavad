'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import Image from 'next/image';
import { timelineData } from '@/config/timeline';

export function Timeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 72%', 'end 68%'],
  });

  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1], {
    clamp: true,
  });
  const markerTop = useTransform(scrollYProgress, [0, 1], ['0%', '100%'], {
    clamp: true,
  });

  return (
    <section
      id="timeline"
      className="relative py-20 md:py-28 px-4 sm:px-8 max-w-6xl mx-auto overflow-x-clip"
    >
      {/* Section Heading */}
      <div className="flex flex-col items-center justify-center mb-14 md:mb-20 text-center">
        <h2 className="font-wc-rough-trad font-normal leading-none text-[clamp(2.8rem,5vw,5rem)] text-[#F97316]">
          TIMELINE
        </h2>
        <p className="font-averta-std text-sm sm:text-base text-[#524a40] mt-2 max-w-xl">
          Key milestones for Amdavad Hacks 2027 — Dates Coming Soon
        </p>
      </div>

      {/* Mathematically Aligned Spine & Milestones */}
      <div ref={containerRef} className="relative">
        {/* Track Base Line (Center on md+, Left on mobile) */}
        <div
          aria-hidden="true"
          className="absolute top-6 bottom-6 left-6 md:left-1/2 md:-translate-x-1/2 w-[4px] rounded-full bg-[#E8D5B5]/80"
        />

        {/* Animated Scroll-Linked Progress Line */}
        <motion.div
          aria-hidden="true"
          style={{ scaleY: lineScaleY, transformOrigin: 'top center' }}
          className="absolute top-6 bottom-6 left-6 md:left-1/2 md:-translate-x-1/2 w-[4px] rounded-full bg-gradient-to-b from-[#D4A853] via-[#F97316] to-[#C2410C] shadow-[0_0_12px_rgba(249,115,22,0.55)] z-10"
        />

        {/* Travelling Amdavad Logo Marker riding exact center line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-6 bottom-6 left-6 md:left-1/2 md:-translate-x-1/2 w-0 z-30"
        >
          <motion.div
            style={{ top: markerTop }}
            className="absolute left-0 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FFF9F0] border-2 border-[#F97316] shadow-[0_0_16px_rgba(249,115,22,0.65)] flex items-center justify-center"
          >
            <Image
              src="/logo.png"
              alt=""
              width={24}
              height={24}
              className="w-6 h-6 object-contain rounded-full"
            />
          </motion.div>
        </div>

        {/* Alternating Milestone Rows */}
        <div className="space-y-10 md:space-y-14">
          {timelineData.events.map((event, idx) => {
            const isLeft = idx % 2 === 0;

            return (
              <div
                key={event.eventNumber}
                className="relative grid grid-cols-1 md:grid-cols-2 items-center"
              >
                {/* Exact Center Node Dot anchored at vertical middle of each card */}
                <div
                  aria-hidden="true"
                  className="absolute top-1/2 -translate-y-1/2 left-6 md:left-1/2 -translate-x-1/2 z-20 w-8 h-8 rounded-full bg-[#FFF9F0] border-2 border-[#D4A853] flex items-center justify-center shadow-sm"
                >
                  <span className="font-sketch-block text-sm text-[#F97316] leading-none">
                    {event.eventNumber}
                  </span>
                </div>

                {/* Horizontal Connector Arm straight into the middle edge of the card */}
                <div
                  aria-hidden="true"
                  className={`hidden md:block absolute top-1/2 -translate-y-1/2 h-[3px] bg-gradient-to-r from-[#D4A853] to-[#F97316] z-10 ${
                    isLeft ? 'right-1/2 w-10' : 'left-1/2 w-10 bg-gradient-to-l'
                  }`}
                />

                {/* Card Container positioned cleanly on Left (even) or Right (odd) */}
                <motion.div
                  initial={{ opacity: 0, x: isLeft ? -24 : 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className={`pl-16 md:pl-0 ${
                    isLeft
                      ? 'md:col-start-1 md:pr-10'
                      : 'md:col-start-2 md:pl-10'
                  }`}
                >
                  <div className="relative rounded-2xl border-2 border-[#D4A853]/80 bg-white p-5 sm:p-6 shadow-[0_8px_28px_-12px_rgba(249,115,22,0.2)] transition-all duration-300 hover:-translate-y-1 hover:border-[#F97316] hover:shadow-[0_14px_34px_-10px_rgba(249,115,22,0.4)]">
                    <div className="flex items-start gap-4">
                      <span
                        aria-hidden="true"
                        className="font-sketch-block text-5xl sm:text-6xl leading-none text-[#F97316] shrink-0"
                      >
                        {event.eventNumber}
                      </span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-averta-std text-[#171717] font-extrabold text-lg sm:text-xl leading-snug">
                          {event.title}
                        </h3>
                        <div className="h-[2.5px] w-28 sm:w-36 bg-gradient-to-r from-[#F97316] via-[#D4A853] to-transparent rounded-full my-2" />
                        <p className="font-averta-std text-xs sm:text-sm font-bold text-[#C2410C] mb-1.5">
                          {event.duration}
                        </p>
                        <p className="font-averta-std text-sm text-[#524a40] leading-relaxed">
                          {event.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
