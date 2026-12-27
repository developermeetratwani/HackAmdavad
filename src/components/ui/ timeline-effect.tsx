'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  MotionValue,
  useMotionValueEvent,
  useTransform,
} from 'motion/react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

const transition = {
  duration: 0,
  ease: 'linear' as const,
};

interface CardAnchor {
  eventNumber: number;
  topX: number;
  topY: number;
  bottomX: number;
  bottomY: number;
}

const MARKER_RADIUS = 38;

function interpolateNumberColor(t: number): string {
  const c = Math.max(0, Math.min(1, t));
  // Mustard (#D4A853) -> Near-black (#171717)
  const r = Math.round(212 + (23 - 212) * c);
  const g = Math.round(168 + (23 - 168) * c);
  const b = Math.round(83 + (23 - 83) * c);
  return `rgb(${r}, ${g}, ${b})`;
}

function buildStructuredPath(anchors: CardAnchor[]): string {
  if (anchors.length < 2) return '';

  // Start at the bottom-middle of card 1.
  let d = `M ${anchors[0].bottomX.toFixed(1)} ${anchors[0].bottomY.toFixed(1)}`;

  for (let i = 0; i < anchors.length - 1; i++) {
    const from = anchors[i];
    const to = anchors[i + 1];
    const dy = to.topY - from.bottomY;
    // Keep control points strictly inside the gap so curves flow cleanly downward.
    const handle = dy > 0 ? dy * 0.55 : 0;

    const cp1x = from.bottomX;
    const cp1y = from.bottomY + handle;
    const cp2x = to.topX;
    const cp2y = to.topY - handle;

    // Curve cleanly from bottom-middle of card i to top-middle of card i+1.
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${to.topX.toFixed(1)} ${to.topY.toFixed(1)}`;

    // Pass vertically behind intermediate cards (z-20) from top-middle to bottom-middle.
    if (i < anchors.length - 2) {
      d += ` L ${to.bottomX.toFixed(1)} ${to.bottomY.toFixed(1)}`;
    }
  }

  return d;
}

export const TimelineEffect = ({
  pathLengths,
  containerRef,
  className,
}: {
  pathLengths: MotionValue[];
  containerRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const markerRef = useRef<SVGGElement | null>(null);
  const anchorsRef = useRef<CardAnchor[]>([]);
  const numberElsRef = useRef<Map<number, HTMLElement>>(new Map());
  const lastKeyRef = useRef('');
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [pathD, setPathD] = useState('');
  const [gradBounds, setGradBounds] = useState({
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1000,
  });

  const pathProgress = useTransform(pathLengths[0], [0, 1], [0, 1], {
    clamp: true,
  });

  const syncMarker = useCallback((progress: number) => {
    const el = pathRef.current;
    const marker = markerRef.current;
    if (!el || !marker) return;
    try {
      const len = el.getTotalLength();
      if (!len) return;
      const clamped = Math.max(0, Math.min(1, progress));
      const pt = el.getPointAtLength(len * clamped);
      marker.setAttribute(
        'transform',
        `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`
      );
      marker.style.opacity = '1';

      // Sync phase numbers 2..N directly to the marker's actual Y position
      // relative to each card's top border so every number transitions from
      // mustard (#D4A853) to black (#171717) right when the circle lands on it.
      const anchors = anchorsRef.current;
      for (let i = 1; i < anchors.length; i++) {
        const anchor = anchors[i];
        const numEl = numberElsRef.current.get(anchor.eventNumber);
        if (!numEl) continue;
        const startY = anchor.topY - (MARKER_RADIUS + 2);
        const endY = anchor.topY;
        const t = (pt.y - startY) / Math.max(1, endY - startY);
        numEl.style.color = interpolateNumberColor(t);
      }
    } catch {
      // Ignore transient SVG geometry errors during resize.
    }
  }, []);

  const measurePath = useCallback(() => {
    const container =
      containerRef?.current ??
      wrapperRef.current?.parentElement?.parentElement ??
      null;
    if (!container) return false;

    const cRect = container.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0) return false;

    const cards = Array.from(
      container.querySelectorAll<HTMLElement>('[data-timeline-card]')
    ).sort(
      (a, b) =>
        Number(a.dataset.timelineCard || 0) -
        Number(b.dataset.timelineCard || 0)
    );

    if (cards.length < 2) return false;

    const nextNumberEls = new Map<number, HTMLElement>();
    const anchors: CardAnchor[] = cards.map((card) => {
      const eventNumber = Number(card.dataset.timelineCard || 0);
      const numEl = card.querySelector<HTMLElement>('[data-timeline-number]');
      if (numEl && eventNumber > 0) {
        nextNumberEls.set(eventNumber, numEl);
      }
      const r = card.getBoundingClientRect();
      const centerX = r.left - cRect.left + r.width / 2;
      return {
        eventNumber,
        topX: centerX,
        topY: r.top - cRect.top,
        bottomX: centerX,
        bottomY: r.bottom - cRect.top,
      };
    });

    anchorsRef.current = anchors;
    numberElsRef.current = nextNumberEls;

    const nextD = buildStructuredPath(anchors);
    if (!nextD) return false;

    const first = anchors[0];
    const last = anchors[anchors.length - 1];

    const key = `${cRect.width.toFixed(1)}|${cRect.height.toFixed(1)}|${nextD}`;
    if (lastKeyRef.current === key) {
      syncMarker(pathProgress.get());
      return true;
    }
    lastKeyRef.current = key;

    setSvgSize({ width: cRect.width, height: cRect.height });
    setPathD(nextD);
    setGradBounds({
      x1: first.bottomX,
      y1: first.bottomY,
      x2: last.topX,
      y2: last.topY,
    });
    return true;
  }, [containerRef, pathProgress, syncMarker]);

  useEffect(() => {
    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measurePath();
      });
    };

    measurePath();

    const container =
      containerRef?.current ??
      wrapperRef.current?.parentElement?.parentElement ??
      null;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMeasure)
        : null;

    if (container && ro) {
      ro.observe(container);
      container
        .querySelectorAll<HTMLElement>('[data-timeline-card]')
        .forEach((card) => ro.observe(card));
    }

    const timelineRoot = document.getElementById('timeline');
    const onCvChange = () => scheduleMeasure();
    timelineRoot?.addEventListener(
      'contentvisibilityautostatechange',
      onCvChange
    );

    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(scheduleMeasure).catch(() => {});
    }
    const t1 = window.setTimeout(scheduleMeasure, 150);
    const t2 = window.setTimeout(scheduleMeasure, 600);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      timelineRoot?.removeEventListener(
        'contentvisibilityautostatechange',
        onCvChange
      );
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [containerRef, measurePath]);

  useEffect(() => {
    if (!pathD) return;
    const raf = window.requestAnimationFrame(() => {
      syncMarker(pathProgress.get());
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pathD, pathProgress, syncMarker]);

  useMotionValueEvent(pathProgress, 'change', (latest) => {
    syncMarker(latest);
  });

  return (
    <div
      ref={wrapperRef}
      className={cn('relative w-full h-full pointer-events-none', className)}
    >
      {pathD && svgSize.width > 0 && svgSize.height > 0 && (
        <svg
          width={svgSize.width}
          height={svgSize.height}
          viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full overflow-visible"
        >
          {/* Dashed guide path connecting bottom-middle to top-middle of each phase */}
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
            ref={pathRef}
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
          <g
            ref={markerRef}
            transform={`translate(${gradBounds.x1}, ${gradBounds.y1})`}
            style={{ opacity: 0 }}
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
          </g>

          <defs>
            <linearGradient
              id="hacksAmdavadPathGrad"
              x1={gradBounds.x1}
              y1={gradBounds.y1}
              x2={gradBounds.x2}
              y2={gradBounds.y2}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#D4A853" />
              <stop offset="50%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#171717" />
            </linearGradient>
          </defs>
        </svg>
      )}
    </div>
  );
};
