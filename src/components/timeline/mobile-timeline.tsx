'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import Image from 'next/image';

import { timelineData } from '@/config/timeline';
import Typography from '../Typography';

function MobileMilestoneItem({
  event,
  index,
}: {
  event: (typeof timelineData.events)[0];
  index: number;
}) {
  const itemRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: itemRef,
    offset: ['start 85%', 'center 50%'],
  });

  const numberColor = useTransform(
    scrollYProgress,
    [0, 0.7],
    ['#D4A853', '#171717']
  );

  const nodeBorder = useTransform(
    scrollYProgress,
    [0, 0.5],
    ['#D4A853', '#F97316']
  );

  const nodeBg = useTransform(
    scrollYProgress,
    [0, 0.5],
    ['#FFF9F0', '#FFEDD5']
  );

  return (
    <motion.div
      ref={itemRef}
      initial={{ opacity: 0, x: 25 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: 'easeOut' }}
      className="relative flex items-start pl-12 sm:pl-16"
    >
      {/* Node Bead on Line */}
      <motion.div
        style={{ borderColor: nodeBorder, backgroundColor: nodeBg }}
        className="absolute left-1 sm:left-2 top-3 z-20 flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 shadow-sm transition-all duration-300"
      >
        <span className="font-sketch-block text-sm sm:text-base font-bold text-[#F97316] leading-none">
          {event.eventNumber}
        </span>
      </motion.div>

      {/* Card Content */}
      <div className="w-full rounded-2xl border-2 border-[#D4A853]/70 bg-gradient-to-b from-white/95 to-[#FFF9F0] p-4 sm:p-5 shadow-[0_8px_24px_-10px_rgba(249,115,22,0.18)] hover:border-[#F97316] transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <h3 className="font-averta-std text-[#F97316] leading-tight font-bold text-lg sm:text-xl">
              {event.title}
            </h3>

            <div className="h-[2px] w-28 sm:w-36 bg-gradient-to-r from-[#F97316] via-[#D4A853] to-transparent rounded-full my-2" />

            <p className="font-averta-std text-xs sm:text-sm font-bold text-[#C2410C] leading-snug mb-1.5">
              {event.duration}
            </p>

            <p className="font-averta-std text-xs sm:text-sm text-[#524a40] leading-relaxed">
              {event.description}
            </p>
          </div>

          <motion.span
            style={{ color: numberColor }}
            className="font-sketch-block text-4xl sm:text-5xl font-normal leading-none shrink-0 opacity-80"
          >
            0{event.eventNumber}
          </motion.span>
        </div>
      </div>
    </motion.div>
  );
}

export function MobileTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 75%', 'end 70%'],
  });

  const progressHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%'], {
    clamp: true,
  });

  return (
    <div ref={containerRef} className="relative w-full max-w-xl mx-auto px-4 py-8">
      {/* Title */}
      <div className="flex flex-col items-center justify-center mb-10 text-center">
        <Typography.H1 className="font-wc-rough-trad font-normal leading-none text-[clamp(2.6rem,7vw,4rem)] text-[#F97316]">
          TIMELINE
        </Typography.H1>
        <p className="font-averta-std text-xs sm:text-sm text-[#524a40] mt-2 text-center max-w-xs sm:max-w-md">
          Key milestones for Amdavad Hacks 2027 — Dates Coming Soon
        </p>
      </div>

      {/* Timeline track container */}
      <div className="relative">
        {/* Base Dashed Guide Line */}
        <div className="absolute left-[19px] sm:left-[23px] top-6 bottom-10 w-[3px] border-l-2 border-dashed border-[#D4A853]/45 pointer-events-none" />

        {/* Animated Glowing Saffron Progress Line */}
        <motion.div
          style={{ height: progressHeight }}
          className="absolute left-[19px] sm:left-[23px] top-6 w-[3px] bg-gradient-to-b from-[#F97316] via-[#D4A853] to-[#F97316] rounded-full shadow-[0_0_12px_rgba(249,115,22,0.8)] origin-top pointer-events-none z-10"
        />

        {/* Floating Amdavad Logo Tracker that travels along the progress line */}
        <motion.div
          style={{ top: progressHeight }}
          className="absolute left-[1px] sm:left-[5px] -translate-y-1/2 z-30 pointer-events-none"
        >
          <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-[#FFF9F0] border-2 border-[#F97316] shadow-[0_0_16px_rgba(249,115,22,0.7)]">
            <span className="absolute inset-0 rounded-full bg-[#F97316]/25 animate-ping" />
            <Image
              src="/logo.png"
              alt="Amdavad Hacks Marker"
              width={26}
              height={26}
              className="w-6 h-6 object-contain rounded-full relative z-10"
            />
          </div>
        </motion.div>

        {/* Milestone Cards */}
        <div className="flex flex-col gap-6">
          {timelineData.events.map((event, idx) => (
            <MobileMilestoneItem
              key={event.eventNumber}
              event={event}
              index={idx}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
