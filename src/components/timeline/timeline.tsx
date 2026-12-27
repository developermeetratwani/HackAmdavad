'use client';

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react';
import { SECTION_VIEWPORT, sectionTransition } from '@/lib/motion';
import Image from 'next/image';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';
import { timelineData } from '@/config/timeline';

import { TimelineEffect } from '../ui/ timeline-effect';
import TimelineEvents from './timeline-events';

interface Point {
  x: number;
  y: number;
}

function buildStraightPath(points: Point[]): string {
  if (points.length === 0) return '';
  const first = points[0];
  if (points.length === 1)
    return `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  const last = points[points.length - 1];
  return `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} L ${first.x.toFixed(1)} ${last.y.toFixed(1)}`;
}

/**
 * Compact straight vertical timeline for mobile & tablet viewports (< lg).
 */
function MobileCurvyTimeline() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const activePathRef = useRef<SVGPathElement | null>(null);
  const mobileNodeRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [mobilePathD, setMobilePathD] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const markerX = useMotionValue(0);
  const markerY = useMotionValue(0);
  const markerReady = useMotionValue(0);
  const nodeYsRef = useRef<number[]>([]);
  const activePathDRef = useRef('');

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start 72%', 'end 68%'],
  });

  const clampedProgress = useTransform(scrollYProgress, [0, 1], [0, 1], {
    clamp: true,
  });

  const measureAndBuild = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const wRect = wrapper.getBoundingClientRect();
    if (wRect.width === 0 || wRect.height === 0) return;

    setSvgSize({ width: wRect.width, height: wRect.height });

    const pts: Point[] = [];
    for (let i = 0; i < timelineData.events.length; i++) {
      const node = mobileNodeRefs.current[i];
      if (!node) continue;
      const nRect = node.getBoundingClientRect();
      pts.push({
        x: nRect.left - wRect.left + nRect.width / 2,
        y: nRect.top - wRect.top + nRect.height / 2,
      });
    }
    if (pts.length < 2) return;

    const d = buildStraightPath(pts);
    activePathDRef.current = d;
    setMobilePathD(d);

    nodeYsRef.current = pts.map((p) => p.y);

    requestAnimationFrame(() => {
      const pathEl = activePathRef.current;
      if (!pathEl) {
        markerX.set(pts[0].x);
        markerY.set(pts[0].y);
        markerReady.set(1);
        return;
      }
      try {
        const len = pathEl.getTotalLength();
        if (len > 0) {
          const p = Math.max(0, Math.min(1, clampedProgress.get()));
          const pt = pathEl.getPointAtLength(len * p);
          markerX.set(pt.x);
          markerY.set(pt.y);
          markerReady.set(1);
        }
      } catch {
        markerX.set(pts[0].x);
        markerY.set(pts[0].y);
        markerReady.set(1);
      }
    });
  }, [clampedProgress, markerReady, markerX, markerY]);

  useLayoutEffect(() => {
    measureAndBuild();
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const ro = new ResizeObserver(() => measureAndBuild());
    ro.observe(wrapper);
    window.addEventListener('resize', measureAndBuild);
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => measureAndBuild()).catch(() => {});
    }
    const timer = window.setTimeout(measureAndBuild, 250);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureAndBuild);
      window.clearTimeout(timer);
    };
  }, [measureAndBuild]);

  useLayoutEffect(() => {
    const pathEl = activePathRef.current;
    if (!pathEl || !mobilePathD) return;
    try {
      const len = pathEl.getTotalLength();
      if (len > 0) {
        const p = Math.max(0, Math.min(1, clampedProgress.get()));
        const pt = pathEl.getPointAtLength(len * p);
        markerX.set(pt.x);
        markerY.set(pt.y);
        markerReady.set(1);
      }
    } catch {
      // Ignore transient SVG geometry errors
    }
  }, [mobilePathD, clampedProgress, markerReady, markerX, markerY]);

  useMotionValueEvent(clampedProgress, 'change', (latest) => {
    const p = Math.max(0, Math.min(1, latest));
    const pathEl = activePathRef.current;
    let currentY = markerY.get();
    if (pathEl && activePathDRef.current) {
      try {
        const len = pathEl.getTotalLength();
        if (len > 0) {
          const pt = pathEl.getPointAtLength(len * p);
          currentY = pt.y;
          markerX.set(pt.x);
          markerY.set(pt.y);
          if (markerReady.get() === 0) markerReady.set(1);
        }
      } catch {
        // Ignore transient SVG geometry errors
      }
    }
    const nodeYs = nodeYsRef.current;
    let reached = 0;
    for (let i = 1; i < nodeYs.length; i++) {
      if (currentY >= nodeYs[i] - 16) reached = i;
    }
    setActiveIndex((prev) => (prev === reached ? prev : reached));
  });

  return (
    <section className="py-16 px-4 sm:px-8 max-w-2xl mx-auto">
      <div className="flex flex-col items-center justify-center mb-10 text-center">
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-surface-tint border border-[#F97316]/35 text-ink-accent text-xs font-bold uppercase tracking-[0.2em] mb-3">
          Road to Finale
        </span>
        <h2 className="font-wc-rough-trad font-normal leading-none text-[clamp(2.6rem,8vw,3.6rem)] text-[#F97316]">
          TIMELINE
        </h2>
        <p className="font-averta-std text-sm text-ink-secondary mt-2 max-w-md">
          From Round 1 Online Qualifiers to the Onsite Grand Finale in Ahmedabad
          — dates announcing soon.
        </p>
      </div>

      <div ref={wrapperRef} className="relative">
        {mobilePathD && svgSize.width > 0 && svgSize.height > 0 && (
          <svg
            aria-hidden="true"
            width={svgSize.width}
            height={svgSize.height}
            viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
            className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
          >
            <defs>
              <linearGradient
                id="ah-mobile-timeline-curve-grad"
                x1="0"
                y1="0"
                x2="0"
                y2={svgSize.height}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#D4A853" />
                <stop offset="45%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#C2410C" />
              </linearGradient>
              <filter
                id="ah-mobile-timeline-glow"
                x="-20%"
                y="-5%"
                width="140%"
                height="110%"
              >
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <path
              d={mobilePathD}
              fill="none"
              stroke="var(--border-gold)"
              strokeWidth="4"
              strokeOpacity="0.45"
              strokeLinecap="round"
              strokeDasharray="10 10"
            />
            <motion.path
              d={mobilePathD}
              fill="none"
              stroke="#F97316"
              strokeWidth="10"
              strokeOpacity="0.22"
              strokeLinecap="round"
              style={{ pathLength: clampedProgress }}
            />
            <motion.path
              ref={activePathRef}
              d={mobilePathD}
              fill="none"
              stroke="url(#ah-mobile-timeline-curve-grad)"
              strokeWidth="5"
              strokeLinecap="round"
              filter="url(#ah-mobile-timeline-glow)"
              style={{ pathLength: clampedProgress }}
            />
          </svg>
        )}

        {mobilePathD && (
          <motion.div
            aria-hidden="true"
            style={{
              x: markerX,
              y: markerY,
              opacity: markerReady,
            }}
            className="pointer-events-none absolute top-0 left-0 -ml-4 -mt-4 z-10 w-8 h-8 rounded-full bg-surface-card border-2 border-[#F97316] shadow-[0_0_16px_rgba(249,115,22,0.55)] flex items-center justify-center"
          >
            <Image
              src="/amdavad-logo.webp"
              alt=""
              width={20}
              height={20}
              className="w-5 h-5 object-contain rounded-full"
              loading="lazy"
            />
          </motion.div>
        )}

        <div className="flex flex-col gap-7 relative z-20">
          {timelineData.events.map((event, idx) => {
            const isReached = idx <= activeIndex;

            return (
              <div
                key={event.eventNumber}
                className="relative flex items-center gap-3"
              >
                <div className="relative w-11 shrink-0 flex items-center justify-center">
                  <div
                    ref={(el) => {
                      mobileNodeRefs.current[idx] = el;
                    }}
                    className={`relative z-20 w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all duration-300 shadow-sm ${
                      isReached
                        ? 'bg-[#171717] border-[#D4A853] text-[#FFF9F0] scale-105 shadow-[0_0_12px_rgba(249,115,22,0.45)]'
                        : 'bg-surface-card border-border-gold text-ink-gold'
                    }`}
                  >
                    <span className="font-averta-std font-black text-sm leading-none">
                      {event.eventNumber}
                    </span>
                  </div>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={SECTION_VIEWPORT}
                  transition={sectionTransition()}
                  className={`flex-1 min-w-0 rounded-2xl border-2 p-4 sm:p-5 transition-colors duration-300 ${
                    isReached
                      ? 'bg-[#171717] border-[#D4A853] shadow-[0_12px_28px_-10px_rgba(249,115,22,0.35)]'
                      : 'bg-surface-card border-border-gold/80 shadow-[0_8px_24px_-12px_rgba(249,115,22,0.2)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3
                      className={`font-averta-std font-extrabold text-base sm:text-lg leading-snug transition-colors duration-300 ${
                        isReached ? 'text-[#FFF9F0]' : 'text-ink-primary'
                      }`}
                    >
                      {event.title}
                    </h3>
                    <span
                      aria-hidden="true"
                      className={`font-averta-std font-black text-2xl leading-none shrink-0 transition-colors duration-300 ${
                        isReached ? 'text-[#FB923C]' : 'text-ink-gold'
                      }`}
                    >
                      0{event.eventNumber}
                    </span>
                  </div>
                  <div className="h-[2px] w-24 bg-gradient-to-r from-[#F97316] via-[#D4A853] to-transparent rounded-full my-1.5" />
                  <p
                    className={`font-averta-std text-xs font-bold mb-1 transition-colors duration-300 ${
                      isReached ? 'text-[#E5BC66]' : 'text-ink-accent'
                    }`}
                  >
                    {event.duration}
                  </p>
                  <p
                    className={`font-averta-std text-xs sm:text-sm leading-relaxed transition-colors duration-300 ${
                      isReached ? 'text-[#E8D5B5]' : 'text-ink-secondary'
                    }`}
                  >
                    <HighlightPrizeText text={event.description} />
                  </p>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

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
      className="mt-16 md:mt-32 mb-20 md:mb-24 relative overflow-x-clip"
    >
      {/* Mobile & Tablet Curvy Compact Timeline (below LG) */}
      <div className="block lg:hidden">
        <MobileCurvyTimeline />
      </div>

      {/* Original Desktop Winding Animated Timeline (LG and above) */}
      <div ref={ref} className="hidden lg:block relative">
        <div className="relative z-20">
          <TimelineEvents />
        </div>
        <div className="absolute inset-0 z-0 pointer-events-none">
          <TimelineEffect
            className="block"
            containerRef={ref}
            pathLengths={[pathLengthFirst]}
          />
        </div>
      </div>
    </div>
  );
}
