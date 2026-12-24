'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardSkeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  Mail,
  MessageCircle,
  PlusCircle,
  RefreshCw,
  Save,
  Ticket,
  Users,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { openRazorpayOrderModal } from '@/components/registration/razorpay-checkout-button';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';
import { tracksConfig } from '@/config/tracks';

interface DashboardMember {
  ticketId: string;
  qrSignature: string;
  role: 'leader' | 'member';
  seatNumber: number;
  fullName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  organization: string;
  degreeOrRole: string;
  skills: string[];
  tshirtSize: string;
  dietaryPreference: string;
  paymentStatus: string;
  checkedIn: boolean;
  confirmationEmailSent: boolean;
}

interface DashboardPayment {
  merchantOrderId: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  phonepeTransactionId?: string | null;
  purpose: string;
  seatsPurchased: number;
  amountInr: number;
  status: string;
  providerMode: string;
  paymentMethodDetail: string | null;
  createdAt: string;
}

interface DashboardData {
  ok: boolean;
  team: {
    teamCode: string;
    teamName: string;
    inviteToken: string;
    participationType: string;
    paymentModel: string;
    maxTeamSize: number;
    paidSeats: number;
    claimedSeats: number;
    allowSelfPayJoin: boolean;
    trackId: string;
    trackTitle: string;
    projectTitle: string;
    projectAbstract: string;
    techStack: string;
    referralCode?: string | null;
    totalDiscountInr?: number;
    totalPaidAmountInr: number;
  };
  joinUrl: string;
  whatsappUrl: string;
  ticketPriceInr: number;
  baseTicketPriceInr?: number;
  discountPerSeatInr?: number;
  globalMaxTeamSize: number;
  members: DashboardMember[];
  payments: DashboardPayment[];
}

export function DashboardClient({
  initialTeamCode,
  initialKey,
}: {
  initialTeamCode: string;
  initialKey: string;
}) {
  const [teamCode, setTeamCode] = useState(initialTeamCode);
  const [accessKey, setAccessKey] = useState(initialKey);

  // Lookup form state
  const [lookupTeamCode, setLookupTeamCode] = useState(initialTeamCode);
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupLast4, setLookupLast4] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Loaded dashboard state
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [buyingSeats, setBuyingSeats] = useState(false);
  const [extraSeats, setExtraSeats] = useState(1);
  const [resendingTicket, setResendingTicket] = useState<string | null>(null);

  // Editable project/team fields
  const [projectTitle, setProjectTitle] = useState('');
  const [projectAbstract, setProjectAbstract] = useState('');
  const [techStack, setTechStack] = useState('');
  const [trackId, setTrackId] = useState('');
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [allowSelfPayJoin, setAllowSelfPayJoin] = useState(false);

  const loadDashboard = useCallback(async (code: string, key: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (code) qs.set('team', code);
      if (key) qs.set('key', key);
      const query = qs.toString();
      const res = await fetch(`/api/team${query ? `?${query}` : ''}`);
      const json = (await res.json()) as DashboardData & { error?: string };
      if (!res.ok || !json.ok) {
        if (code || key) {
          setLookupError(json.error || 'Could not load team dashboard.');
        }
        setData(null);
      } else {
        setData(json);
        setTeamCode(json.team.teamCode);
        setProjectTitle(json.team.projectTitle || '');
        setProjectAbstract(json.team.projectAbstract || '');
        setTechStack(json.team.techStack || '');
        setTrackId(json.team.trackId || '');
        setMaxTeamSize(json.team.maxTeamSize);
        setAllowSelfPayJoin(json.team.allowSelfPayJoin);
        setLookupError(null);
        // Strip sensitive key parameter from browser address bar once HttpOnly cookie is issued
        if (typeof window !== 'undefined' && window.location.search) {
          window.history.replaceState(null, '', '/dashboard');
          setAccessKey('');
        }
      }
    } catch {
      setLookupError('Network error while loading dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(initialTeamCode, initialKey);
  }, [initialTeamCode, initialKey, loadDashboard]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await fetch('/api/team/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamCode: lookupTeamCode.trim(),
          leaderEmail: lookupEmail.trim(),
          phoneLast4: lookupLast4.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        teamCode?: string;
        error?: string;
      };
      if (!res.ok || !json.teamCode) {
        setLookupError(json.error || 'Invalid team credentials.');
      } else {
        setTeamCode(json.teamCode);
        await loadDashboard(json.teamCode, '');
      }
    } catch {
      setLookupError('Network error during team lookup.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSignOut = async () => {
    await fetch('/api/team', { method: 'DELETE' });
    setData(null);
    setTeamCode('');
    setAccessKey('');
  };

  const handleSaveSettings = async (regenerateInvite = false) => {
    if (!data) return;
    setSaving(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/team', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamCode,
          key: accessKey,
          projectTitle,
          projectAbstract,
          techStack,
          trackId,
          maxTeamSize,
          allowSelfPayJoin,
          regenerateInvite,
        }),
      });
      const json = (await res.json()) as DashboardData & { error?: string };
      if (!res.ok || !json.ok) {
        setActionMessage(json.error || 'Failed to update team settings.');
      } else {
        setData(json);
        setActionMessage(
          regenerateInvite
            ? 'New WhatsApp / invite link generated!'
            : 'Team & project settings saved!'
        );
      }
    } catch {
      setActionMessage('Network error while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleBuySeats = async () => {
    if (!data) return;
    setBuyingSeats(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/team/add-seats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamCode,
          key: accessKey,
          extraSeats,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        merchantOrderId?: string;
        razorpayOrderId?: string;
        keyId?: string;
        amountPaise?: number;
        currency?: string;
        error?: string;
      };
      if (
        !res.ok ||
        !json.merchantOrderId ||
        !json.razorpayOrderId ||
        !json.amountPaise
      ) {
        setActionMessage(json.error || 'Unable to initiate Razorpay checkout.');
        setBuyingSeats(false);
        return;
      }
      const merchantOrderId = json.merchantOrderId;
      await openRazorpayOrderModal({
        keyId: json.keyId,
        orderId: json.razorpayOrderId,
        merchantOrderId,
        amountPaise: json.amountPaise,
        currency: json.currency || 'INR',
        description: `Add ${extraSeats} Seat(s) — ${data.team.teamName}`,
        redirectCallback: true,
        onSuccess: (result) => {
          window.location.href =
            result.redirectUrl ||
            `/payment/status?orderId=${encodeURIComponent(merchantOrderId)}`;
        },
        onCancel: () => {
          setActionMessage(
            'Payment modal closed before completion. No extra seats were added.'
          );
          setBuyingSeats(false);
        },
        onError: (msg) => {
          setActionMessage(msg);
          setBuyingSeats(false);
        },
      });
    } catch {
      setActionMessage('Network error starting Razorpay checkout.');
      setBuyingSeats(false);
    }
  };

  const handleResendEmail = async (ticketId: string) => {
    setResendingTicket(ticketId);
    setActionMessage(null);
    try {
      const res = await fetch('/api/team/resend-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamCode,
          key: accessKey,
          ticketId,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        dispatch?: { status: string; provider: string };
        error?: string;
      };
      if (!res.ok) {
        setActionMessage(json.error || 'Could not resend email.');
      } else {
        setActionMessage(
          json.dispatch?.status === 'sent'
            ? `Confirmation ticket resent to ${ticketId} via ${json.dispatch.provider}.`
            : `Email logged to Preview Vault for ${ticketId}.`
        );
        await loadDashboard(teamCode, accessKey);
      }
    } catch {
      setActionMessage('Network error resending email.');
    } finally {
      setResendingTicket(null);
    }
  };

  const handleCopyInvite = async () => {
    if (!data?.joinUrl) return;
    await navigator.clipboard.writeText(data.joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const maxBuyableSeats = data
    ? Math.max(0, data.globalMaxTeamSize - data.team.paidSeats)
    : 0;

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316]"
          >
            <ArrowLeft className="size-4" />
            <span>Back to {EVENT_CONFIG.name}</span>
          </Link>

          <div className="flex items-center gap-4 text-xs sm:text-sm font-semibold">
            {data && (
              <button
                type="button"
                onClick={handleSignOut}
                className="text-red-700 dark:text-red-300 hover:underline cursor-pointer"
              >
                Lock / Sign Out
              </button>
            )}
            <Link href="/register" className="text-ink-accent hover:underline">
              Register New Team →
            </Link>
          </div>
        </div>

        {loading ? (
          <DashboardSkeleton label="Loading your Team Dashboard..." />
        ) : !data ? (
          <div className="max-w-lg mx-auto rounded-3xl border-2 border-border-gold bg-surface-card p-7 sm:p-10 shadow-xl">
            <div className="text-center mb-6">
              <AmdavadLogo
                className="h-12 w-auto object-contain mx-auto mb-3"
                width={180}
                height={58}
              />
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-widest mb-2">
                <LayoutDashboard className="size-3.5" />
                Team Leader Portal
              </span>
              <h1 className="font-sketch-block text-3xl text-ink-primary">
                Access Team <span className="text-[#F97316]">Dashboard</span>
              </h1>
              <p className="text-sm text-ink-secondary mt-2">
                Manage teammates, share your WhatsApp invite link, add paid
                seats, or download QR tickets.
              </p>
            </div>

            <form onSubmit={handleLookup} className="space-y-4">
              <div>
                <label
                  htmlFor="dash-team-code"
                  className="block text-sm font-bold text-ink-primary mb-1"
                >
                  Team Code
                </label>
                <input
                  id="dash-team-code"
                  type="text"
                  required
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={lookupTeamCode}
                  onChange={(e) => setLookupTeamCode(e.target.value)}
                  placeholder="AH27-XXXXX"
                  className="w-full px-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="dash-leader-email"
                  className="block text-sm font-bold text-ink-primary mb-1"
                >
                  Team Leader Email
                </label>
                <input
                  id="dash-leader-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="leader@example.com"
                  className="w-full px-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="dash-phone-last4"
                  className="block text-sm font-bold text-ink-primary mb-1"
                >
                  Last 4 Digits of Leader Mobile
                </label>
                <input
                  id="dash-phone-last4"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  required
                  value={lookupLast4}
                  onChange={(e) => setLookupLast4(e.target.value)}
                  placeholder="4104"
                  className="w-full px-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                />
              </div>

              {lookupError && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold"
                >
                  {lookupError}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                disabled={lookupLoading}
                className="w-full py-3.5 flex items-center justify-center gap-2 font-bold"
              >
                <KeyRound className="size-4" />
                <span>
                  {lookupLoading ? 'Verifying...' : 'Open Team Dashboard'}
                </span>
              </Button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Team Header Card */}
            <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-wider mb-2">
                    <Users className="size-3.5" />
                    Team Code: {data.team.teamCode}
                  </span>
                  <h1 className="font-sketch-block text-3xl sm:text-4xl text-ink-primary">
                    {data.team.teamName}
                  </h1>
                  <p className="text-sm text-ink-secondary mt-1">
                    Track: <strong>{data.team.trackTitle}</strong> • Total Paid:{' '}
                    <strong>₹{data.team.totalPaidAmountInr}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div className="rounded-2xl bg-surface-page border border-border-subtle px-4 py-2.5 text-center">
                    <p className="text-[11px] uppercase font-bold text-ink-muted">
                      Joined
                    </p>
                    <p className="text-xl font-extrabold text-ink-primary">
                      {data.team.claimedSeats} / {data.team.maxTeamSize}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-surface-page border border-border-subtle px-4 py-2.5 text-center">
                    <p className="text-[11px] uppercase font-bold text-ink-muted">
                      Pre-Paid Seats
                    </p>
                    <p className="text-xl font-extrabold text-[#16A34A]">
                      {data.team.paidSeats}
                    </p>
                  </div>
                </div>
              </div>

              {actionMessage && (
                <div
                  role="status"
                  className="mt-4 rounded-xl bg-surface-tint border border-[#F97316]/40 px-4 py-3 text-sm font-semibold text-ink-primary"
                >
                  {actionMessage}
                </div>
              )}
            </div>

            {/* Invite Teammates + Add Paid Seats */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-3xl border-2 border-[#16A34A]/40 bg-surface-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-lg text-ink-primary flex items-center gap-2">
                    <MessageCircle className="size-5 text-[#16A34A]" />
                    <span>Add Teammates via WhatsApp or Link</span>
                  </h2>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveSettings(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-ink-accent hover:underline cursor-pointer"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>Rotate Link</span>
                  </button>
                </div>

                <p className="text-sm text-ink-secondary">
                  {data.team.paidSeats > data.team.claimedSeats
                    ? `You have ${data.team.paidSeats - data.team.claimedSeats} pre-paid seat(s) waiting! Share this link so teammates claim their ticket at ₹0.`
                    : data.team.claimedSeats < data.team.maxTeamSize
                      ? `Your team still has ${data.team.maxTeamSize - data.team.claimedSeats} open slot(s). Teammates can join via link and pay ₹${data.ticketPriceInr} each (when self-pay is enabled) or you can pre-pay seats on the right.`
                      : `All ${data.team.maxTeamSize} seats are filled!`}
                </p>

                <div className="rounded-xl bg-surface-page border border-border-subtle px-3.5 py-2.5 text-xs font-mono break-all">
                  {data.joinUrl}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={data.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-sm font-bold"
                  >
                    <MessageCircle className="size-4" />
                    <span>Invite on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card border-2 border-ink-primary/70 text-sm font-bold cursor-pointer"
                  >
                    {copied ? (
                      <Check className="size-4 text-[#16A34A]" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                    <span>{copied ? 'Copied!' : 'Copy Invite Link'}</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-3xl border-2 border-border-gold bg-surface-card p-6 space-y-4">
                <h2 className="font-bold text-lg text-ink-primary flex items-center gap-2">
                  <PlusCircle className="size-5 text-[#F97316]" />
                  <span>Add Pre-Paid Team Seats</span>
                </h2>
                {maxBuyableSeats > 0 ? (
                  <>
                    <p className="text-xs sm:text-sm text-ink-secondary">
                      Upgrade your team size or pre-pay tickets (₹
                      {data.ticketPriceInr} each) via Razorpay so teammates join
                      at ₹0.
                      {(data.discountPerSeatInr ?? 0) > 0 &&
                        data.team.referralCode && (
                          <span className="block text-xs font-bold text-[#16A34A] mt-1">
                            Referral coupon {data.team.referralCode} discount
                            applied (-₹{data.discountPerSeatInr}/seat).
                          </span>
                        )}
                    </p>
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="extra-seats"
                        className="text-sm font-bold"
                      >
                        Seats:
                      </label>
                      <select
                        id="extra-seats"
                        value={extraSeats}
                        onChange={(e) => setExtraSeats(Number(e.target.value))}
                        className="px-3 py-2 rounded-xl border-2 border-border-subtle bg-surface-page text-sm font-bold"
                      >
                        {Array.from(
                          { length: maxBuyableSeats },
                          (_, i) => i + 1
                        ).map((n) => (
                          <option key={n} value={n}>
                            +{n} Seat{n > 1 ? 's' : ''} (₹
                            {n * data.ticketPriceInr})
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button
                      variant="primary"
                      disabled={buyingSeats}
                      onClick={handleBuySeats}
                      className="w-full py-3 flex items-center justify-center gap-2 font-bold"
                    >
                      <CreditCard className="size-4" />
                      <span>
                        {buyingSeats
                          ? 'Opening Razorpay...'
                          : `Pay ₹${extraSeats * data.ticketPriceInr} via Razorpay`}
                      </span>
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-ink-secondary">
                    Your team already has the maximum {data.globalMaxTeamSize}{' '}
                    paid seats!
                  </p>
                )}
              </div>
            </div>

            {/* Roster */}
            <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 space-y-4">
              <h2 className="font-bold text-xl text-ink-primary">
                Team Members &amp; Tickets
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.members.map((m) => (
                  <div
                    key={m.ticketId}
                    className="rounded-2xl border-2 border-border-subtle bg-surface-input p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-accent">
                          {m.role} • Seat #{m.seatNumber}
                        </span>
                        <h3 className="font-bold text-base text-ink-primary">
                          {m.fullName}
                        </h3>
                        <p className="text-xs text-ink-secondary">
                          {m.organization} • {m.degreeOrRole}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-surface-card border border-border-gold font-mono text-xs font-bold">
                        {m.ticketId}
                      </span>
                    </div>

                    <div className="text-xs text-ink-secondary space-y-0.5">
                      <p>Email: {m.email}</p>
                      <p>
                        Phone: {m.phone} • T-Shirt: {m.tshirtSize}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5 text-[#16A34A]" />
                        <span>
                          {m.paymentStatus === 'covered_by_leader'
                            ? 'Pre-paid by Leader'
                            : 'Paid via Razorpay'}
                          {m.confirmationEmailSent
                            ? ' • Email Sent'
                            : ' • Email Logged'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        href={`/ticket/${encodeURIComponent(m.ticketId)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171717] text-[#FFF9F0] text-xs font-bold"
                      >
                        <Ticket className="size-3.5" />
                        <span>QR E-Ticket</span>
                      </Link>
                      <button
                        type="button"
                        disabled={resendingTicket === m.ticketId}
                        onClick={() => handleResendEmail(m.ticketId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-card border border-border-gold text-xs font-bold cursor-pointer hover:border-[#F97316]"
                      >
                        <Mail className="size-3.5 text-[#F97316]" />
                        <span>
                          {resendingTicket === m.ticketId
                            ? 'Sending...'
                            : 'Resend Ticket Email'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Project & Team Settings */}
            <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 space-y-5">
              <GujaratiPattern className="w-full h-4 opacity-70" />
              <h2 className="font-bold text-xl text-ink-primary">
                Project Idea &amp; Team Settings
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="dash-track"
                    className="block text-sm font-bold mb-1"
                  >
                    Innovation Track
                  </label>
                  <select
                    id="dash-track"
                    value={trackId}
                    onChange={(e) => setTrackId(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  >
                    {tracksConfig.tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dash-size"
                    className="block text-sm font-bold mb-1"
                  >
                    Allowed Team Size
                  </label>
                  <select
                    id="dash-size"
                    value={maxTeamSize}
                    onChange={(e) => setMaxTeamSize(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  >
                    {Array.from(
                      { length: data.globalMaxTeamSize },
                      (_, i) => i + 1
                    )
                      .filter(
                        (n) =>
                          n >=
                          Math.max(data.team.claimedSeats, data.team.paidSeats)
                      )
                      .map((n) => (
                        <option key={n} value={n}>
                          {n === 1 ? '1 (Solo)' : `${n} Members`}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dash-title"
                    className="block text-sm font-bold mb-1"
                  >
                    Project Idea Title
                  </label>
                  <input
                    id="dash-title"
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dash-stack"
                    className="block text-sm font-bold mb-1"
                  >
                    Tech Stack
                  </label>
                  <input
                    id="dash-stack"
                    type="text"
                    value={techStack}
                    onChange={(e) => setTechStack(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="dash-abstract"
                    className="block text-sm font-bold mb-1"
                  >
                    Problem Statement / Abstract
                  </label>
                  <textarea
                    id="dash-abstract"
                    rows={3}
                    value={projectAbstract}
                    onChange={(e) => setProjectAbstract(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSelfPayJoin}
                  onChange={(e) => setAllowSelfPayJoin(e.target.checked)}
                  className="size-4 accent-[#F97316]"
                />
                <span>
                  Allow additional teammates (up to {maxTeamSize}) to join via
                  invite link by paying their own ₹{data.ticketPriceInr}{' '}
                  Razorpay ticket
                </span>
              </label>

              <Button
                variant="primary"
                disabled={saving}
                onClick={() => handleSaveSettings(false)}
                className="py-3 px-6 flex items-center gap-2 font-bold"
              >
                <Save className="size-4" />
                <span>{saving ? 'Saving...' : 'Save Team Changes'}</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
