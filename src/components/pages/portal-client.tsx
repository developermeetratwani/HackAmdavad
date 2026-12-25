'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  Share2,
  Ticket,
  Users,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { DashboardSkeleton } from '@/components/ui/skeleton';
import { EVENT_CONFIG } from '@/config/event';

interface PortalResponse {
  ok: boolean;
  authenticated: boolean;
  eventMeta: {
    eventDatesText: string;
    venueText: string;
    registrationOpen: boolean;
    ticketPriceInr: number;
    eventStartIso: string | null;
  };
  user?: {
    email: string;
    name: string;
    phone: string;
    organization: string;
    profileType: string;
    createdAt: string;
  };
  registration?: {
    hasTeam: boolean;
    isLeader: boolean;
    teamCode: string | null;
    teamName: string | null;
    teamStatus: string | null;
    trackTitle: string | null;
    claimedSeats: number;
    paidSeats: number;
    maxTeamSize: number;
    totalPaidAmountInr: number;
    hasPaid: boolean;
    ticketId: string | null;
    paymentStatus: string | null;
    projectSubmitted: boolean;
    projectTitle: string;
  };
  volunteer?: {
    code: string;
    active: boolean;
    approvalStatus: string;
  } | null;
}

function computeCountdown(targetIso: string | null) {
  if (!targetIso) return null;
  const targetMs = new Date(targetIso).getTime();
  if (!Number.isFinite(targetMs)) return null;
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, finished: diff === 0 };
}

export function PortalClient() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PortalResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] =
    useState<ReturnType<typeof computeCountdown>>(null);

  const loadPortal = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const json = (await res.json()) as PortalResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || 'Unable to load your portal.');
        return;
      }
      setData(json);
    } catch {
      setError('Network error loading portal. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  useEffect(() => {
    const targetIso = data?.eventMeta?.eventStartIso || null;
    if (!targetIso) {
      setCountdown(null);
      return;
    }
    setCountdown(computeCountdown(targetIso));
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(targetIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [data?.eventMeta?.eventStartIso]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  const reg = data?.registration;
  const steps = [
    {
      label: 'Free Account Created',
      done: Boolean(data?.authenticated),
      detail: data?.user?.email || 'Saved for official event email updates',
    },
    {
      label: 'Team Created or Joined',
      done: Boolean(reg?.hasTeam),
      detail: reg?.hasTeam
        ? `${reg.teamName} (${reg.teamCode})`
        : 'Register solo/team or join a teammate’s invite code',
      href: reg?.hasTeam ? '/dashboard' : '/register',
      cta: reg?.hasTeam ? 'Open Team' : 'Register Team',
    },
    {
      label: `Ticket Paid (₹${data?.eventMeta?.ticketPriceInr ?? 99})`,
      done: Boolean(reg?.hasPaid),
      detail: reg?.hasPaid
        ? `Confirmed (${reg.paidSeats}/${reg.maxTeamSize} paid seats)`
        : 'Complete Razorpay checkout to lock your seat',
      href: reg?.hasPaid ? '/dashboard' : '/register',
      cta: reg?.hasPaid
        ? 'View Receipts'
        : `Pay ₹${data?.eventMeta?.ticketPriceInr ?? 99}`,
    },
    {
      label: 'QR E-Ticket Issued',
      done: Boolean(reg?.ticketId),
      detail: reg?.ticketId
        ? `Ticket ID: ${reg.ticketId}`
        : 'Generated automatically after payment verification',
      href: reg?.ticketId
        ? `/ticket/${encodeURIComponent(reg.ticketId)}`
        : undefined,
      cta: reg?.ticketId ? 'Open E-Ticket' : undefined,
    },
    {
      label: 'Project Idea Submitted',
      done: Boolean(reg?.projectSubmitted),
      detail: reg?.projectSubmitted
        ? reg.projectTitle
        : 'Add your project title, abstract & tech stack anytime in Team Dashboard',
      href: reg?.hasTeam ? '/dashboard' : '/register',
      cta: reg?.hasTeam ? 'Edit Project' : 'Get Started',
    },
  ];

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AmdavadLogo className="h-10 w-auto" />
            <div>
              <h1 className="font-averta-std font-extrabold text-xl sm:text-2xl text-ink-primary">
                Hacker Portal
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary">
                {EVENT_CONFIG.name} • Your Personal Launchpad
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-border-subtle bg-surface-card text-xs sm:text-sm font-bold text-ink-primary hover:border-[#D4A853]"
            >
              <ExternalLink className="size-4" />
              <span>View Event Info</span>
            </Link>
            {data?.authenticated && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-ink-primary/70 bg-[#171717] text-xs sm:text-sm font-bold text-[#FFF9F0] cursor-pointer hover:bg-[#333]"
              >
                <LogOut className="size-4" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>

        {loading && <DashboardSkeleton label="Loading your hacker portal..." />}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-3xl border-2 border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 p-6 text-sm font-semibold text-red-800 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {!loading && data && !data.authenticated && (
          <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-8 text-center space-y-4">
            <h2 className="font-bold text-2xl text-ink-primary">
              Sign In to Open Your Portal
            </h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto">
              Create a free account to receive hackathon announcements by email
              and track your countdown, registration, payment, E-Ticket, and
              project submission in one place.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-ink-primary/70 bg-[#F97316] text-white text-sm font-bold shadow-[0_3px_0_0_#171717]"
              >
                <span>Create Free Account</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-border-gold bg-surface-page text-ink-primary text-sm font-bold"
              >
                <span>Sign In</span>
              </Link>
            </div>
          </section>
        )}

        {!loading && data?.authenticated && data.user && (
          <>
            {/* Countdown & Event Banner */}
            <section
              aria-label="Hackathon countdown and status"
              className="rounded-3xl border-2 border-border-gold bg-[#171717] text-[#FFF9F0] p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F97316]/20 border border-[#F97316]/50 text-[#FDBA74] text-[11px] font-bold uppercase tracking-widest">
                    <CalendarClock className="size-3.5" />
                    Hackathon Countdown
                  </span>
                  <h2 className="font-averta-std font-extrabold text-2xl sm:text-3xl">
                    Namaste, {data.user.name}!
                  </h2>
                  <p className="text-xs sm:text-sm text-[#E8D5B5] flex items-center gap-1.5">
                    <MapPin className="size-4 text-[#F97316] shrink-0" />
                    <span>
                      {data.eventMeta.eventDatesText} •{' '}
                      {data.eventMeta.venueText}
                    </span>
                  </p>
                </div>

                {!reg?.hasPaid && data.eventMeta.registrationOpen && (
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F97316] text-white text-sm font-bold border-2 border-[#FFF9F0]/25 hover:bg-[#ea580c]"
                  >
                    <span>
                      Complete Registration (₹{data.eventMeta.ticketPriceInr})
                    </span>
                    <ArrowRight className="size-4" />
                  </Link>
                )}
              </div>

              {countdown && !countdown.finished ? (
                <div className="grid grid-cols-4 gap-3 max-w-lg tabular-nums">
                  {[
                    { label: 'Days', value: countdown.days },
                    { label: 'Hours', value: countdown.hours },
                    { label: 'Minutes', value: countdown.minutes },
                    { label: 'Seconds', value: countdown.seconds },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="rounded-2xl bg-white/10 border border-[#D4A853]/35 p-3 text-center"
                    >
                      <div className="text-2xl sm:text-3xl font-extrabold text-white">
                        {String(unit.value).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#D4A853]">
                        {unit.label}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-white/10 border border-[#D4A853]/35 px-4 py-3 text-xs sm:text-sm text-[#FDE68A] font-semibold">
                  {countdown?.finished
                    ? 'Amdavad Hacks 2027 is live! Keep your E-Ticket ready for check-in.'
                    : 'Exact kickoff countdown will unlock once official dates are announced. Your email is saved for instant launch alerts.'}
                </div>
              )}
            </section>

            <GujaratiPattern className="w-full h-4 opacity-70" />

            {/* Journey Checklist */}
            <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-lg text-ink-primary">
                    Your Registration Checklist
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Track every milestone from signup to project submission.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-extrabold tabular-nums">
                  {steps.filter((s) => s.done).length}/{steps.length} Complete
                </span>
              </div>

              <ol className="space-y-3">
                {steps.map((step) => (
                  <li
                    key={step.label}
                    className={`rounded-2xl border-2 p-4 flex flex-wrap items-center justify-between gap-3 ${
                      step.done
                        ? 'border-green-300 dark:border-green-800/70 bg-green-50/70 dark:bg-green-950/30'
                        : 'border-border-subtle bg-surface-page'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {step.done ? (
                        <CheckCircle2 className="size-5 text-[#16A34A] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="size-5 text-ink-muted shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-bold text-sm text-ink-primary">
                          {step.label}
                        </p>
                        <p className="text-xs text-ink-secondary mt-0.5">
                          {step.detail}
                        </p>
                      </div>
                    </div>

                    {step.href && step.cta && (
                      <Link
                        href={step.href}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-gold bg-surface-card text-xs font-bold text-ink-primary hover:border-[#F97316]"
                      >
                        <span>{step.cta}</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </section>

            {/* Quick Action Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Link
                href="/register"
                className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5 hover:border-[#F97316] transition-colors space-y-2"
              >
                <Ticket className="size-6 text-[#F97316]" />
                <h3 className="font-bold text-base text-ink-primary">
                  {reg?.hasPaid ? 'Add Seats / Register' : 'Pay & Lock Seat'}
                </h3>
                <p className="text-xs text-ink-secondary">
                  ₹{data.eventMeta.ticketPriceInr}/person via Razorpay — solo or
                  teams of 1–4 members.
                </p>
              </Link>

              <Link
                href="/dashboard"
                className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5 hover:border-[#F97316] transition-colors space-y-2"
              >
                <LayoutDashboard className="size-6 text-[#F97316]" />
                <h3 className="font-bold text-base text-ink-primary">
                  Team &amp; Project Hub
                </h3>
                <p className="text-xs text-ink-secondary">
                  Manage invite links, view receipts, and submit your project
                  idea &amp; tech stack.
                </p>
              </Link>

              <Link
                href="/join"
                className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5 hover:border-[#F97316] transition-colors space-y-2"
              >
                <Users className="size-6 text-[#F97316]" />
                <h3 className="font-bold text-base text-ink-primary">
                  Join Existing Team
                </h3>
                <p className="text-xs text-ink-secondary">
                  Have a teammate&apos;s invite link or code? Claim your seat
                  directly here.
                </p>
              </Link>

              {data.volunteer && (
                <Link
                  href="/volunteer/dashboard"
                  className="rounded-2xl border-2 border-border-gold bg-surface-tint p-5 hover:border-[#F97316] transition-colors space-y-2 sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <Share2 className="size-6 text-[#F97316] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-bold text-base text-ink-primary">
                        Volunteer Portal Linked ({data.volunteer.code})
                      </h3>
                      <p className="text-xs text-ink-secondary">
                        Status: {data.volunteer.approvalStatus.toUpperCase()} —
                        open your referral link, QR code, and leaderboard rank.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-accent">
                    Open Volunteer Dashboard <ArrowRight className="size-3.5" />
                  </span>
                </Link>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
