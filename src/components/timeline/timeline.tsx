'use client';

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react';
import Image from 'next/image';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';
import { timelineData } from '@/config/timeline';

interface Point {
  x: number;
  y: number;
}

function buildSerpentinePath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const dy = p1.y - p0.y;
    const cp1x = p0.x;
    const cp1y = p0.y + dy * 0.56;
    const cp2x = p1.x;
    const cp2y = p1.y - dy * 0.56;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function Timeline() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const activePathRef = useRef<SVGPathElement | null>(null);
  const desktopNodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mobileNodeRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [desktopPathD, setDesktopPathD] = useState('');
  const [mobilePathD, setMobilePathD] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const markerX = useMotionValue(0);
  const markerY = useMotionValue(0);
  const markerReady = useMotionValue(0);

  const desktopThresholdsRef = useRef<number[]>([]);
  const mobileThresholdsRef = useRef<number[]>([]);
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

    const isDesktop = window.matchMedia('(min-width: 768px)').matches;
    const refs = isDesktop ? desktopNodeRefs.current : mobileNodeRefs.current;

    const pts: Point[] = [];
    for (let i = 0; i < timelineData.events.length; i++) {
      const node = refs[i];
      if (!node) continue;
      const nRect = node.getBoundingClientRect();
      pts.push({
        x: nRect.left - wRect.left + nRect.width / 2,
        y: nRect.top - wRect.top + nRect.height / 2,
      });
    }

    if (pts.length < 2) return;

    const d = buildSerpentinePath(pts);
    activePathDRef.current = d;

    if (isDesktop) {
      setDesktopPathD(d);
      setMobilePathD('');
    } else {
      setMobilePathD(d);
      setDesktopPathD('');
    }

    // Approximate cumulative fraction of each node along vertical span
    const firstY = pts[0].y;
    const lastY = pts[pts.length - 1].y;
    const span = Math.max(1, lastY - firstY);
    const thresholds = pts.map((p) => (p.y - firstY) / span);
    if (isDesktop) {
      desktopThresholdsRef.current = thresholds;
    } else {
      mobileThresholdsRef.current = thresholds;
    }

    // Position marker immediately on current scroll position (or Node 1)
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

    const onResize = () => measureAndBuild();
    window.addEventListener('resize', onResize);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => measureAndBuild()).catch(() => {});
    }

    // Second pass after initial animations settle
    const timer = window.setTimeout(measureAndBuild, 250);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      window.clearTimeout(timer);
    };
  }, [measureAndBuild]);

  const currentPathD = desktopPathD || mobilePathD;

  useLayoutEffect(() => {
    const pathEl = activePathRef.current;
    if (!pathEl || !currentPathD) return;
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
  }, [currentPathD, clampedProgress, markerReady, markerX, markerY]);

  useMotionValueEvent(clampedProgress, 'change', (latest) => {
    const p = Math.max(0, Math.min(1, latest));
    const pathEl = activePathRef.current;
    if (pathEl && activePathDRef.current) {
      try {
        const len = pathEl.getTotalLength();
        if (len > 0) {
          const pt = pathEl.getPointAtLength(len * p);
          markerX.set(pt.x);
          markerY.set(pt.y);
          if (markerReady.get() === 0) markerReady.set(1);
        }
      } catch {
        // Ignore transient SVG geometry errors
      }
    }

    const isDesktop =
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 768px)').matches;
    const thresholds = isDesktop
      ? desktopThresholdsRef.current
      : mobileThresholdsRef.current;
    let reached = 0;
    for (let i = 0; i < thresholds.length; i++) {
      if (p >= thresholds[i] - 0.04) reached = i;
    }
    setActiveIndex((prev) => (prev === reached ? prev : reached));
  });

  return (
    <section
      id="timeline"
      className="relative py-20 md:py-28 px-4 sm:px-8 max-w-6xl mx-auto overflow-x-clip"
    >
      {/* Section Heading */}
      <div className="flex flex-col items-center justify-center mb-14 md:mb-20 text-center">
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-surface-tint border border-[#F97316]/35 text-ink-accent text-xs font-bold uppercase tracking-[0.2em] mb-3">
          Road to Finale
        </span>
        <h2 className="font-wc-rough-trad font-normal leading-none text-[clamp(2.8rem,5vw,5rem)] text-[#F97316]">
          TIMELINE
        </h2>
        <p className="font-averta-std text-sm sm:text-base text-ink-secondary mt-3 max-w-xl">
          Follow the winding journey from Round 1 Online Qualifiers to the
          Onsite Grand Finale in Ahmedabad — dates announcing soon.
        </p>
      </div>

      {/* Responsive Structured Container with Dynamic Curvy SVG S-Path */}
      <div ref={wrapperRef} className="relative">
        {/* Exact Serpentine S-Curve SVG Layer */}
        {currentPathD && svgSize.width > 0 && svgSize.height > 0 && (
          <svg
            aria-hidden="true"
            width={svgSize.width}
            height={svgSize.height}
            viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
            className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
          >
            <defs>
              <linearGradient
                id="ah-timeline-curve-grad"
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
                id="ah-timeline-glow"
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

            {/* Dashed Sandstone Guide Track */}
            <path
              d={currentPathD}
              fill="none"
              stroke="var(--border-gold)"
              strokeWidth="4"
              strokeOpacity="0.45"
              strokeLinecap="round"
              strokeDasharray="10 10"
            />

            {/* Soft Ambient Halo Under Scroll Progress */}
            <motion.path
              d={currentPathD}
              fill="none"
              stroke="#F97316"
              strokeWidth="10"
              strokeOpacity="0.22"
              strokeLinecap="round"
              style={{ pathLength: clampedProgress }}
            />

            {/* Primary Scroll-Drawn Glowing Serpentine Curve */}
            <motion.path
              ref={activePathRef}
              d={currentPathD}
              fill="none"
              stroke="url(#ah-timeline-curve-grad)"
              strokeWidth="5"
              strokeLinecap="round"
              filter="url(#ah-timeline-glow)"
              style={{ pathLength: clampedProgress }}
            />
          </svg>
        )}

        {/* Travelling Amdavad Emblem Marker anchored EXACTLY to the curve */}
        {currentPathD && (
          <motion.div
            aria-hidden="true"
            style={{
              x: markerX,
              y: markerY,
              opacity: markerReady,
            }}
            className="pointer-events-none absolute top-0 left-0 -ml-5 -mt-5 z-30 w-10 h-10 rounded-full bg-surface-card border-2 border-[#F97316] shadow-[0_0_20px_rgba(249,115,22,0.55)] flex items-center justify-center"
          >
            <Image
              src="/logo.png"
              alt=""
              width={24}
              height={24}
              className="w-6 h-6 object-contain rounded-full"
            />
          </motion.div>
        )}

        {/* Desktop & Tablet Alternating Grid with Open Center River Channel */}
        <div className="hidden md:flex flex-col gap-12 lg:gap-16 relative z-20">
          {timelineData.events.map((event, idx) => {
            const isLeft = idx % 2 === 0;
            const isReached = idx <= activeIndex;

            return (
              <div
                key={event.eventNumber}
                className="grid grid-cols-[minmax(0,1fr)_minmax(140px,220px)_minmax(0,1fr)] items-center"
              >
                {/* Left Column */}
                <div className="col-start-1">
                  {isLeft && (
                    <div className="relative flex items-center">
                      <motion.div
                        initial={{ opacity: 0, x: -22 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className="w-full rounded-2xl border-2 border-border-gold/80 bg-surface-card p-6 shadow-[0_10px_30px_-14px_rgba(249,115,22,0.22)] dark:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] transition-all duration-300 hover:-translate-y-1 hover:border-[#F97316]"
                      >
                        <div className="flex items-start gap-4">
                          <span
                            aria-hidden="true"
                            className={`font-sketch-block text-5xl lg:text-6xl leading-none shrink-0 transition-colors duration-300 ${
                              isReached ? 'text-[#F97316]' : 'text-ink-gold'
                            }`}
                          >
                            0{event.eventNumber}
                          </span>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-averta-std text-ink-primary font-extrabold text-lg lg:text-xl leading-snug">
                              {event.title}
                            </h3>
                            <div className="h-[2.5px] w-28 bg-gradient-to-r from-[#F97316] via-[#D4A853] to-transparent rounded-full my-2" />
                            <p className="font-averta-std text-xs lg:text-sm font-bold text-ink-accent mb-1.5">
                              {event.duration}
                            </p>
                            <p className="font-averta-std text-sm text-ink-secondary leading-relaxed">
                              <HighlightPrizeText text={event.description} />
                            </p>
                          </div>
                        </div>
                      </motion.div>

                      {/* Horizontal Stem + Exact Curve Waypoint Node on Left Bank */}
                      <div
                        aria-hidden="true"
                        className="w-5 h-[3px] bg-gradient-to-r from-border-gold to-[#F97316] shrink-0"
                      />
                      <div
                        ref={(el) => {
                          desktopNodeRefs.current[idx] = el;
                        }}
                        className={`relative z-20 -mr-5 w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-300 shadow-md ${
                          isReached
                            ? 'bg-[#F97316] border-[#FFF9F0] dark:border-[#13110F] text-white scale-110 shadow-[0_0_16px_rgba(249,115,22,0.6)]'
                            : 'bg-surface-card border-border-gold text-ink-gold'
                        }`}
                      >
                        <span className="font-sketch-block text-base leading-none">
                          {event.eventNumber}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Open Center River Channel (unobstructed curved SVG flows here) */}
                <div aria-hidden="true" className="col-start-2" />

                {/* Right Column */}
                <div className="col-start-3">
                  {!isLeft && (
                    <div className="relative flex items-center">
                      {/* Exact Curve Waypoint Node on Right Bank + Horizontal Stem */}
                      <div
                        ref={(el) => {
                          desktopNodeRefs.current[idx] = el;
                        }}
                        className={`relative z-20 -ml-5 w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-300 shadow-md ${
                          isReached
                            ? 'bg-[#F97316] border-[#FFF9F0] dark:border-[#13110F] text-white scale-110 shadow-[0_0_16px_rgba(249,115,22,0.6)]'
                            : 'bg-surface-card border-border-gold text-ink-gold'
                        }`}
                      >
                        <span className="font-sketch-block text-base leading-none">
                          {event.eventNumber}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="w-5 h-[3px] bg-gradient-to-l from-border-gold to-[#F97316] shrink-0"
                      />

                      <motion.div
                        initial={{ opacity: 0, x: 22 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className="w-full rounded-2xl border-2 border-border-gold/80 bg-surface-card p-6 shadow-[0_10px_30px_-14px_rgba(249,115,22,0.22)] dark:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] transition-all duration-300 hover:-translate-y-1 hover:border-[#F97316]"
                      >
                        <div className="flex items-start gap-4">
                          <span
                            aria-hidden="true"
                            className={`font-sketch-block text-5xl lg:text-6xl leading-none shrink-0 transition-colors duration-300 ${
                              isReached ? 'text-[#F97316]' : 'text-ink-gold'
                            }`}
                          >
                            0{event.eventNumber}
                          </span>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-averta-std text-ink-primary font-extrabold text-lg lg:text-xl leading-snug">
                              {event.title}
                            </h3>
                            <div className="h-[2.5px] w-28 bg-gradient-to-r from-[#F97316] via-[#D4A853] to-transparent rounded-full my-2" />
                            <p className="font-averta-std text-xs lg:text-sm font-bold text-ink-accent mb-1.5">
                              {event.duration}
                            </p>
                            <p className="font-averta-std text-sm text-ink-secondary leading-relaxed">
                              <HighlightPrizeText text={event.description} />
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Curvy Single-Column Timeline (subtle alternating S-curve along left gutter) */}
        <div className="flex md:hidden flex-col gap-7 relative z-20">
          {timelineData.events.map((event, idx) => {
            const swayRight = idx % 2 === 1;
            const isReached = idx <= activeIndex;

            return (
              <div
                key={event.eventNumber}
                className="relative flex items-center gap-3"
              >
                {/* Gutter holding alternating node so SVG forms a genuine S-curve on mobile */}
                <div className="relative w-14 shrink-0 flex items-center justify-center">
                  <div
                    ref={(el) => {
                      mobileNodeRefs.current[idx] = el;
                    }}
                    className={`relative z-20 w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all duration-300 shadow-sm ${
                      swayRight ? 'translate-x-2.5' : '-translate-x-2.5'
                    } ${
                      isReached
                        ? 'bg-[#F97316] border-[#FFF9F0] dark:border-[#13110F] text-white scale-105 shadow-[0_0_12px_rgba(249,115,22,0.55)]'
                        : 'bg-surface-card border-border-gold text-ink-gold'
                    }`}
                  >
                    <span className="font-sketch-block text-sm leading-none">
                      {event.eventNumber}
                    </span>
                  </div>
                </div>

                {/* Card */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="flex-1 min-w-0 rounded-2xl border-2 border-border-gold/80 bg-surface-card p-4 sm:p-5 shadow-[0_8px_24px_-12px_rgba(249,115,22,0.2)] dark:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.6)]"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-averta-std text-ink-primary font-extrabold text-base sm:text-lg leading-snug">
                      {event.title}
                    </h3>
                    <span
                      aria-hidden="true"
                      className={`font-sketch-block text-2xl leading-none shrink-0 ${
                        isReached ? 'text-[#F97316]' : 'text-ink-gold'
                      }`}
                    >
                      0{event.eventNumber}
                    </span>
                  </div>
                  <div className="h-[2px] w-24 bg-gradient-to-r from-[#F97316] via-[#D4A853] to-transparent rounded-full my-1.5" />
                  <p className="font-averta-std text-xs font-bold text-ink-accent mb-1">
                    {event.duration}
                  </p>
                  <p className="font-averta-std text-xs sm:text-sm text-ink-secondary leading-relaxed">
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
