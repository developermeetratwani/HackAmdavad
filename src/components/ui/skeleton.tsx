import React from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('ah-skeleton', className)}
      {...props}
    />
  );
}

export function PageShellSkeleton({
  label = 'Loading page...',
}: {
  label?: string;
}) {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8"
    >
      <span className="sr-only">{label}</span>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-5 w-36 rounded-full" />
          <Skeleton className="h-8 w-32 rounded-full" />
        </div>
        <div className="flex flex-col items-center gap-3 py-4">
          <Skeleton className="h-12 w-40 rounded-xl" />
          <Skeleton className="h-6 w-56 rounded-full" />
          <Skeleton className="h-10 w-80 max-w-full rounded-xl" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="rounded-3xl border-2 border-border-gold/60 bg-surface-card p-6 sm:p-8 space-y-5">
          <Skeleton className="h-6 w-48" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-44 rounded-xl" />
        </div>
      </div>
    </main>
  );
}

export function RegisterPageSkeleton() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8"
    >
      <span className="sr-only">Loading registration page...</span>
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Skeleton className="h-5 w-44 rounded-full" />
          <div className="flex gap-3">
            <Skeleton className="h-8 w-40 rounded-full" />
            <Skeleton className="h-8 w-36 rounded-full" />
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 mb-8">
          <Skeleton className="h-14 w-44 rounded-xl" />
          <Skeleton className="h-6 w-64 max-w-full rounded-full" />
          <Skeleton className="h-11 w-80 max-w-full rounded-xl" />
          <Skeleton className="h-4 w-[520px] max-w-full" />
        </div>

        <div className="max-w-2xl mx-auto mb-8 grid grid-cols-3 gap-2 sm:gap-4">
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 rounded-3xl border-2 border-border-gold/60 bg-surface-card p-6 sm:p-9 space-y-6">
            <Skeleton className="h-4 w-full rounded-full" />
            <Skeleton className="h-8 w-72 max-w-full" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-14 w-48 rounded-xl" />
          </div>

          <div className="lg:col-span-4 rounded-3xl border-2 border-border-gold/60 bg-surface-card p-6 space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </main>
  );
}

export function DashboardSkeleton({
  label = 'Loading dashboard...',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="rounded-3xl border-2 border-border-gold/60 bg-surface-card p-6 sm:p-8 space-y-6"
    >
      <span className="sr-only">{label}</span>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2 flex-1 min-w-[200px]">
          <Skeleton className="h-7 w-56 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function TicketSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="rounded-3xl border-2 border-border-gold/60 bg-surface-card p-6 sm:p-8"
    >
      <span className="sr-only">Loading your E-Ticket...</span>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-5 flex flex-col items-center gap-3">
          <Skeleton className="h-52 w-52 rounded-2xl" />
          <Skeleton className="h-4 w-36 rounded-full" />
        </div>
        <div className="md:col-span-7 space-y-4">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-4 w-48" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
          <Skeleton className="h-12 w-44 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function CompactCardSkeleton({
  label = 'Loading...',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="rounded-3xl border-2 border-border-gold/60 bg-surface-card p-6 sm:p-8 space-y-4"
    >
      <span className="sr-only">{label}</span>
      <Skeleton className="h-6 w-40 rounded-full" />
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <div className="pt-2 space-y-3">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}
