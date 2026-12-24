'use client';

import React, { useState } from 'react';

export interface RevenueSlice {
  id: string;
  label: string;
  amountInr: number;
  count: number;
  color: string;
  description: string;
}

interface RevenuePieChartProps {
  netReceivedInr: number;
  grossRevenueInr: number;
  slices: RevenueSlice[];
  onSelectSlice?: (id: string) => void;
}

export function RevenuePieChart({
  netReceivedInr,
  grossRevenueInr,
  slices,
  onSelectSlice,
}: RevenuePieChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const positiveSlices = slices.filter((s) => s.amountInr > 0);
  const totalTracked = positiveSlices.reduce((sum, s) => sum + s.amountInr, 0);

  const radius = 72;
  const strokeWidth = 28;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = positiveSlices.map((slice) => {
    const ratio = totalTracked > 0 ? slice.amountInr / totalTracked : 0;
    const dashLength = ratio * circumference;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += dashLength;
    return {
      ...slice,
      ratio,
      pct: totalTracked > 0 ? (ratio * 100).toFixed(1) : '0.0',
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset,
    };
  });

  const activeSlice = segments.find((s) => s.id === activeId) || null;

  return (
    <figure className="rounded-2xl border-2 border-border-gold bg-surface-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <figcaption className="font-bold text-base sm:text-lg text-ink-primary">
            Payment &amp; Refund Revenue Breakdown
          </figcaption>
          <p className="text-xs text-ink-secondary mt-0.5">
            Live snapshot across captured revenue, refunds, pending checkouts,
            and failed orders. Click a segment to inspect in the ledger.
          </p>
        </div>
        <div className="text-right tabular-nums">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Gross Captured
          </div>
          <div className="text-xl font-extrabold text-ink-primary">
            ₹{grossRevenueInr.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6 items-center">
        <div className="relative mx-auto w-[212px] h-[212px] flex items-center justify-center">
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={
              totalTracked > 0
                ? `Revenue pie chart showing net received ₹${netReceivedInr} out of ₹${grossRevenueInr} gross captured`
                : 'Revenue pie chart with no payments recorded yet'
            }
          >
            <title>Payment and Refund Breakdown</title>
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-border-subtle opacity-45"
            />
            {segments.map((seg) => {
              const isActive = activeId === seg.id;
              return (
                <circle
                  key={seg.id}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isActive ? strokeWidth + 5 : strokeWidth}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-200 cursor-pointer"
                  opacity={activeId && !isActive ? 0.4 : 1}
                  onMouseEnter={() => setActiveId(seg.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onClick={() => onSelectSlice?.(seg.id)}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              {activeSlice ? activeSlice.label : 'Net Received'}
            </span>
            <span className="text-2xl font-extrabold text-ink-primary tabular-nums leading-tight mt-0.5">
              ₹
              {(activeSlice
                ? activeSlice.amountInr
                : netReceivedInr
              ).toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] font-semibold text-ink-secondary tabular-nums mt-0.5">
              {activeSlice
                ? `${activeSlice.pct}% • ${activeSlice.count} txn`
                : grossRevenueInr > 0
                  ? `${((netReceivedInr / grossRevenueInr) * 100).toFixed(0)}% retained`
                  : 'No orders yet'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {slices.map((slice) => {
            const pct =
              totalTracked > 0
                ? ((slice.amountInr / totalTracked) * 100).toFixed(1)
                : '0.0';
            const isHighlighted = activeId === slice.id;
            return (
              <button
                key={slice.id}
                type="button"
                onMouseEnter={() => setActiveId(slice.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(slice.id)}
                onBlur={() => setActiveId(null)}
                onClick={() => onSelectSlice?.(slice.id)}
                className={`text-left rounded-xl border-2 px-3.5 py-2.5 transition-all cursor-pointer ${
                  isHighlighted
                    ? 'border-ink-primary bg-surface-page shadow-sm'
                    : 'border-border-subtle bg-surface-page/70 hover:border-border-gold'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink-primary">
                    <span
                      className="size-3 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    {slice.label}
                  </span>
                  <span className="text-[11px] font-bold text-ink-muted tabular-nums">
                    {pct}%
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-1 tabular-nums">
                  <span className="text-lg font-extrabold text-ink-primary">
                    ₹{slice.amountInr.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] font-semibold text-ink-secondary">
                    {slice.count} {slice.count === 1 ? 'order' : 'orders'}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">
                  {slice.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </figure>
  );
}
