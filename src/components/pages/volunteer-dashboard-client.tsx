'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardSkeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Clock,
  Copy,
  Download,
  Link2,
  LogOut,
  MapPin,
  MousePointerClick,
  QrCode,
  RefreshCw,
  Share2,
  ShieldAlert,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { EVENT_CONFIG } from '@/config/event';
import { VolunteerApprovalStatus } from '@/types/registration';

interface ReferredTeamSummary {
  teamCode: string;
  teamName: string;
  participationType: string;
  trackTitle: string;
  claimedSeats: number;
  maxTeamSize: number;
  organization: string;
  totalPaidAmountInr: number;
  createdAt: string;
}

interface LeaderboardEntry {
  rank: number;
  code: string;
  name: string;
  organization: string;
  city: string;
  referredTeamsCount: number;
  referredParticipantsCount: number;
  linkClicks: number;
  isCurrentUser: boolean;
}

interface DashboardResponse {
  ok: true;
  eventDatesText: string;
  venueText: string;
  volunteer: {
    code: string;
    name: string;
    email: string;
    phone: string;
    organization: string;
    roleTitle: string;
    city: string;
    active: boolean;
    approvalStatus: VolunteerApprovalStatus;
    discountLabel: string;
    finalUnitPriceInr: number;
    baseUnitPriceInr: number;
  };
  affiliateUrl: string | null;
  directRegisterUrl: string | null;
  whatsappShareUrl: string | null;
  qrCodeDataUrl: string | null;
  stats: {
    linkClicks: number;
    referredTeamsCount: number;
    referredParticipantsCount: number;
    referredRevenueInr: number;
    totalDiscountGivenInr: number;
    conversionRatePercent: number;
    referredTeams: ReferredTeamSummary[];
  } | null;
  leaderboard: {
    entries: LeaderboardEntry[];
    myRank: number | null;
    totalRankedVolunteers: number;
  } | null;
}

export function VolunteerDashboardClient() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      const res = await fetch('/api/volunteers/dashboard', {
        cache: 'no-store',
      });
      if (res.status === 401) {
        setUnauthorized(true);
        setData(null);
        return;
      }
      const json = (await res.json()) as DashboardResponse & {
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Unable to load volunteer dashboard.');
        return;
      }
      setUnauthorized(false);
      setData(json);
    } catch {
      setError('Network error loading dashboard. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleLogout = async () => {
    await fetch('/api/volunteers/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    window.location.href = '/volunteer?tab=login';
  };

  const handleCopyAffiliate = async () => {
    if (!data?.affiliateUrl) return;
    await navigator.clipboard.writeText(data.affiliateUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleDownloadQr = () => {
    if (!data?.qrCodeDataUrl || !data.volunteer.code) return;
    const link = document.createElement('a');
    link.href = data.qrCodeDataUrl;
    link.download = `amdavad-hacks-volunteer-${data.volunteer.code.toLowerCase()}.png`;
    link.click();
  };

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AmdavadLogo className="h-10 w-auto" />
            <div>
              <h1 className="font-averta-std font-extrabold text-xl sm:text-2xl text-ink-primary">
                Volunteer Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary">
                {EVENT_CONFIG.name} • Dedicated Crew Portal
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/volunteer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-border-subtle bg-surface-card text-xs sm:text-sm font-bold text-ink-primary hover:border-[#D4A853]"
            >
              <ArrowLeft className="size-4" />
              <span>Volunteer Page</span>
            </Link>
            {data && (
              <>
                <button
                  type="button"
                  onClick={() => void loadDashboard(true)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-border-gold bg-surface-card text-xs sm:text-sm font-bold text-ink-primary cursor-pointer hover:border-[#F97316] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`size-4 ${refreshing ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-ink-primary/70 bg-[#171717] text-xs sm:text-sm font-bold text-[#FFF9F0] cursor-pointer hover:bg-[#333]"
                >
                  <LogOut className="size-4" />
                  <span>Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Event Timings & Status Banner */}
        <section
          aria-label="Event timing and status"
          className="rounded-3xl border-2 border-border-gold bg-[#171717] text-[#FFF9F0] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CalendarClock className="size-6 text-[#F97316] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#D4A853]">
                Event Schedule &amp; Timing
              </p>
              <p className="text-base sm:text-lg font-extrabold mt-0.5">
                {data?.eventDatesText ||
                  'Round 1 (Online): 17–18 April 2027 • Round 2 (Onsite): Coming Soon'}
              </p>
              <p className="text-xs sm:text-sm text-[#E8D5B5] flex items-center gap-1.5 mt-1">
                <MapPin className="size-3.5 text-[#F97316]" />
                <span>
                  {data?.venueText || 'Ahmedabad, Gujarat, India (Venue TBA)'}
                </span>
              </p>
            </div>
          </div>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] text-white text-xs sm:text-sm font-bold border-2 border-[#FFF9F0]/30 hover:bg-[#ea580c]"
          >
            <span>Open Registration Page</span>
          </Link>
        </section>

        {loading && (
          <DashboardSkeleton label="Loading your volunteer dashboard..." />
        )}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-3xl border-2 border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 p-6 text-sm font-semibold text-red-800 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {!loading && unauthorized && (
          <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-8 text-center space-y-4">
            <h2 className="font-bold text-xl text-ink-primary">
              Sign In Required
            </h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto">
              Only registered volunteers and applicants can open this dashboard.
              Sign in with Google or your registered email/code and password to
              check your approval status or download your QR code.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/volunteer?tab=login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-ink-primary/70 bg-[#F97316] text-white text-sm font-bold shadow-[0_3px_0_0_#171717]"
              >
                Volunteer Login
              </Link>
              <Link
                href="/volunteer?tab=signup"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-border-gold bg-surface-page text-ink-primary text-sm font-bold"
              >
                Apply as Volunteer
              </Link>
            </div>
          </div>
        )}

        {!loading && data && data.volunteer.approvalStatus === 'pending' && (
          <section className="rounded-3xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/50 p-6 sm:p-8 space-y-4">
            <div className="flex items-start gap-3">
              <Clock className="size-7 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 dark:text-amber-200 text-[11px] font-bold uppercase tracking-wider mb-1">
                  Pending Admin Approval
                </span>
                <h2 className="font-extrabold text-xl sm:text-2xl text-ink-primary">
                  Application Received, {data.volunteer.name}!
                </h2>
                <p className="text-sm text-ink-secondary mt-1 leading-relaxed">
                  Organizers must approve volunteer applications before your
                  personalized referral link and downloadable QR code go live.
                  We&apos;ll email <strong>{data.volunteer.email}</strong> once
                  approved — or click <strong>Refresh</strong> above anytime.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-surface-card p-4">
                <p className="text-[11px] font-bold text-ink-muted uppercase">
                  Requested Code
                </p>
                <p className="font-mono font-bold text-base text-ink-primary mt-0.5">
                  {data.volunteer.code}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-surface-card p-4">
                <p className="text-[11px] font-bold text-ink-muted uppercase">
                  Role Wing
                </p>
                <p className="font-bold text-sm text-ink-primary mt-0.5">
                  {data.volunteer.roleTitle}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-surface-card p-4">
                <p className="text-[11px] font-bold text-ink-muted uppercase">
                  Campus / Org
                </p>
                <p className="font-bold text-sm text-ink-primary mt-0.5">
                  {data.volunteer.organization}
                </p>
              </div>
            </div>
          </section>
        )}

        {!loading && data && data.volunteer.approvalStatus === 'rejected' && (
          <section className="rounded-3xl border-2 border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 p-6 sm:p-8 flex items-start gap-3">
            <ShieldAlert className="size-7 text-red-700 dark:text-red-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-extrabold text-xl text-red-900 dark:text-red-200">
                Application Not Approved
              </h2>
              <p className="text-sm text-red-800 dark:text-red-200 mt-1 leading-relaxed">
                Your volunteer request for code{' '}
                <code className="font-mono font-bold">
                  {data.volunteer.code}
                </code>{' '}
                is currently not approved. Reach out to{' '}
                <a
                  href="mailto:contact@amdavadhacks.com"
                  className="font-bold underline"
                >
                  contact@amdavadhacks.com
                </a>{' '}
                if you think this was a mistake.
              </p>
            </div>
          </section>
        )}

        {!loading &&
          data &&
          data.volunteer.approvalStatus === 'approved' &&
          !data.volunteer.active && (
            <section className="rounded-3xl border-2 border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/50 p-6 sm:p-8 flex items-start gap-3">
              <ShieldAlert className="size-7 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-extrabold text-xl text-amber-950">
                  Account Temporarily Paused
                </h2>
                <p className="text-sm text-amber-900 dark:text-amber-200 mt-1">
                  An organizer has temporarily paused your referral code{' '}
                  <code className="font-mono font-bold">
                    {data.volunteer.code}
                  </code>
                  . Contact{' '}
                  <a
                    href="mailto:contact@amdavadhacks.com"
                    className="font-bold underline"
                  >
                    contact@amdavadhacks.com
                  </a>{' '}
                  to reactivate it.
                </p>
              </div>
            </section>
          )}

        {!loading &&
          data &&
          data.volunteer.approvalStatus === 'approved' &&
          data.volunteer.active &&
          data.stats && (
            <div className="space-y-6">
              {/* Personalized QR & Referral Link */}
              <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-7 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6 items-center">
                <div className="flex flex-col items-center gap-3">
                  {data.qrCodeDataUrl ? (
                    <div className="rounded-2xl border-2 border-border-gold bg-white p-3 shadow-xs">
                      <img
                        src={data.qrCodeDataUrl}
                        alt={`Personalized registration QR code for ${data.volunteer.code}`}
                        width={180}
                        height={180}
                        className="block w-44 h-44"
                      />
                    </div>
                  ) : (
                    <div className="w-44 h-44 rounded-2xl border-2 border-border-subtle flex items-center justify-center">
                      <QrCode className="size-10 text-ink-muted" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 border-ink-primary/70 bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:bg-surface-tint"
                  >
                    <Download className="size-3.5" />
                    <span>Download QR PNG</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] text-[11px] font-bold uppercase tracking-wider mb-1">
                      Approved Volunteer • {data.volunteer.roleTitle}
                    </span>
                    <h2 className="font-extrabold text-xl sm:text-2xl text-ink-primary">
                      Welcome, {data.volunteer.name}!
                    </h2>
                    <p className="text-sm text-ink-secondary mt-1">
                      Share your personalized link or QR code — every team that
                      registers through it is credited to{' '}
                      <code className="font-mono font-bold text-ink-primary">
                        {data.volunteer.code}
                      </code>
                      . ({data.volunteer.discountLabel})
                    </p>
                  </div>

                  {data.affiliateUrl && (
                    <div className="rounded-2xl border-2 border-border-subtle bg-surface-page p-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link2 className="size-4 text-[#F97316] shrink-0" />
                        <span className="font-mono text-xs sm:text-sm text-ink-primary truncate">
                          {data.affiliateUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyAffiliate()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-ink-primary/70 bg-[#F97316] text-white text-xs font-bold cursor-pointer hover:bg-[#ea580c]"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="size-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {data.whatsappShareUrl && (
                    <a
                      href={data.whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs sm:text-sm font-bold border-2 border-[#14532D] hover:bg-[#15803d]"
                    >
                      <Share2 className="size-4" />
                      <span>Share on WhatsApp</span>
                    </a>
                  )}
                </div>
              </section>

              {/* Stats Grid */}
              <section
                aria-label="Referral performance metrics"
                className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
              >
                <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                  <p className="text-xs font-bold text-ink-muted flex items-center gap-1.5">
                    <MousePointerClick className="size-4 text-[#F97316]" />
                    Link Clicks
                  </p>
                  <p className="text-2xl font-extrabold text-ink-primary mt-1">
                    {data.stats.linkClicks}
                  </p>
                </div>
                <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                  <p className="text-xs font-bold text-ink-muted flex items-center gap-1.5">
                    <Users className="size-4 text-[#F97316]" />
                    Referred Teams
                  </p>
                  <p className="text-2xl font-extrabold text-ink-primary mt-1">
                    {data.stats.referredTeamsCount}
                  </p>
                </div>
                <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                  <p className="text-xs font-bold text-ink-muted flex items-center gap-1.5">
                    <TrendingUp className="size-4 text-[#16A34A]" />
                    Participants
                  </p>
                  <p className="text-2xl font-extrabold text-ink-primary mt-1">
                    {data.stats.referredParticipantsCount}
                  </p>
                </div>
                <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                  <p className="text-xs font-bold text-ink-muted">
                    Conversion / Revenue
                  </p>
                  <p className="text-xl font-extrabold text-[#16A34A] mt-1">
                    ₹{data.stats.referredRevenueInr}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {data.stats.conversionRatePercent}% click-to-team
                  </p>
                </div>
              </section>

              {/* Attributed Teams Table */}
              <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6">
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="vol-teams-caption"
                  className="ah-table-wrapper"
                >
                  <table className="text-left text-xs sm:text-sm">
                    <caption
                      id="vol-teams-caption"
                      className="text-left font-bold text-lg text-ink-primary mb-3"
                    >
                      Teams Registered Through Your Link
                    </caption>
                    <thead className="bg-surface-page border-b-2 border-border-subtle">
                      <tr>
                        <th scope="col" className="p-3 font-bold">
                          Team
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          Track
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          College / Org
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          Members
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          Paid
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8D5B5]">
                      {data.stats.referredTeams.map((t) => (
                        <tr key={t.teamCode}>
                          <td className="p-3">
                            <div className="font-bold text-ink-primary">
                              {t.teamName}
                            </div>
                            <div className="font-mono text-[11px] text-ink-muted">
                              {t.teamCode}
                            </div>
                          </td>
                          <td className="p-3">{t.trackTitle}</td>
                          <td className="p-3">{t.organization}</td>
                          <td className="p-3 font-semibold">
                            {t.claimedSeats}/{t.maxTeamSize}
                          </td>
                          <td className="p-3 font-bold text-[#16A34A]">
                            ₹{t.totalPaidAmountInr}
                          </td>
                        </tr>
                      ))}
                      {data.stats.referredTeams.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="p-6 text-center text-xs text-ink-muted"
                          >
                            No teams registered yet. Share your QR code or
                            affiliate link above to get started!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Volunteer Referral Leaderboard */}
              {data.leaderboard && (
                <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2
                        id="vol-leaderboard-caption"
                        className="font-bold text-lg text-ink-primary flex items-center gap-2"
                      >
                        <Trophy className="size-5 text-[#F97316]" />
                        <span>Volunteer Leaderboard</span>
                      </h2>
                      <p className="text-xs text-ink-secondary mt-0.5">
                        Ranked by confirmed participants referred, then teams,
                        then link clicks. Only public crew stats are shown.
                      </p>
                    </div>
                    {data.leaderboard.myRank !== null && (
                      <div className="px-3.5 py-1.5 rounded-full bg-surface-tint border-2 border-[#F97316]/60 text-xs font-extrabold text-ink-primary tabular-nums">
                        Your Rank: #{data.leaderboard.myRank} of{' '}
                        {data.leaderboard.totalRankedVolunteers}
                      </div>
                    )}
                  </div>

                  <div
                    tabIndex={0}
                    role="region"
                    aria-labelledby="vol-leaderboard-caption"
                    className="ah-table-wrapper"
                  >
                    <table className="text-left text-xs sm:text-sm">
                      <thead className="bg-surface-page border-b-2 border-border-subtle">
                        <tr>
                          <th scope="col" className="p-3 font-bold">
                            Rank
                          </th>
                          <th scope="col" className="p-3 font-bold">
                            Volunteer
                          </th>
                          <th scope="col" className="p-3 font-bold">
                            College / Org
                          </th>
                          <th scope="col" className="p-3 font-bold">
                            Participants
                          </th>
                          <th scope="col" className="p-3 font-bold">
                            Teams
                          </th>
                          <th scope="col" className="p-3 font-bold">
                            Clicks
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8D5B5]">
                        {data.leaderboard.entries.map((entry) => {
                          const badgeClass =
                            entry.rank === 1
                              ? 'bg-[#FACC15] text-[#171717]'
                              : entry.rank === 2
                                ? 'bg-slate-200 text-slate-900'
                                : entry.rank === 3
                                  ? 'bg-orange-200 text-orange-950'
                                  : 'bg-surface-page text-ink-secondary border border-border-subtle';
                          return (
                            <tr
                              key={entry.code}
                              className={
                                entry.isCurrentUser
                                  ? 'bg-surface-tint/70'
                                  : undefined
                              }
                            >
                              <td className="p-3 tabular-nums">
                                <span
                                  className={`inline-flex items-center justify-center min-w-8 px-2 py-0.5 rounded-full text-xs font-extrabold ${badgeClass}`}
                                >
                                  #{entry.rank}
                                </span>
                              </td>
                              <td className="p-3">
                                <div className="font-bold text-ink-primary flex flex-wrap items-center gap-1.5">
                                  <span>{entry.name}</span>
                                  {entry.isCurrentUser && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#F97316] text-white text-[10px] font-bold uppercase">
                                      You
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono text-[11px] text-ink-muted">
                                  {entry.code}
                                </div>
                              </td>
                              <td className="p-3">
                                <div>{entry.organization}</div>
                                {entry.city && (
                                  <div className="text-[11px] text-ink-muted">
                                    {entry.city}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 font-extrabold text-[#16A34A] tabular-nums">
                                {entry.referredParticipantsCount}
                              </td>
                              <td className="p-3 font-semibold tabular-nums">
                                {entry.referredTeamsCount}
                              </td>
                              <td className="p-3 text-ink-secondary tabular-nums">
                                {entry.linkClicks}
                              </td>
                            </tr>
                          );
                        })}
                        {data.leaderboard.entries.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="p-6 text-center text-xs text-ink-muted"
                            >
                              No active volunteers ranked yet. Share your link
                              to claim #1!
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </div>
          )}
      </div>
    </main>
  );
}
