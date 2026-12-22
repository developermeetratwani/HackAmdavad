'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Copy,
  LayoutDashboard,
  Mail,
  MapPin,
  MessageCircle,
  Printer,
  Send,
  Shirt,
  Ticket,
  Utensils,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';

interface TicketPayload {
  ok: boolean;
  participant: {
    ticketId: string;
    qrSignature: string;
    role: 'leader' | 'member';
    seatNumber: number;
    fullName: string;
    email: string;
    phone: string;
    organization: string;
    degreeOrRole: string;
    city: string;
    state: string;
    tshirtSize: string;
    dietaryPreference: string;
    skills: string[];
    paymentStatus: string;
    paymentOrderId: string;
    ticketAmountInr: number;
    checkedIn: boolean;
    confirmationEmailSent: boolean;
    createdAt: string;
  };
  team: {
    teamCode: string;
    teamName: string;
    trackTitle: string;
    maxTeamSize: number;
    paidSeats: number;
    claimedSeats: number;
    leaderName: string;
    canManageTeam?: boolean;
  };
  members: Array<{
    ticketId: string;
    fullName: string;
    role: string;
    seatNumber: number;
    organization: string;
  }>;
  qrDataUrl: string;
  joinUrl: string;
  whatsappUrl: string;
  eventInfo: {
    dates: string;
    venue: string;
  };
  latestEmailLog: {
    status: string;
    provider: string;
  } | null;
}

export function TicketClient({
  ticketId,
  accessKey,
}: {
  ticketId: string;
  accessKey: string;
}) {
  const [data, setData] = useState<TicketPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const query = accessKey ? `?key=${encodeURIComponent(accessKey)}` : '';
    fetch(`/api/ticket/${encodeURIComponent(ticketId)}${query}`)
      .then((r) => r.json() as Promise<TicketPayload & { error?: string }>)
      .then((json) => {
        if (!json.ok) {
          setError(json.error || 'Ticket could not be loaded.');
        } else {
          setData(json);
          if (accessKey && typeof window !== 'undefined') {
            window.history.replaceState(
              null,
              '',
              `/ticket/${encodeURIComponent(ticketId)}`
            );
          }
        }
      })
      .catch(() => setError('Unable to load ticket.'))
      .finally(() => setLoading(false));
  }, [ticketId, accessKey]);

  const handleResend = async () => {
    setResending(true);
    setResendMsg(null);
    try {
      const res = await fetch(`/api/ticket/${encodeURIComponent(ticketId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: accessKey }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        dispatch?: { status: string; provider: string; error?: string };
        error?: string;
      };
      if (!res.ok) {
        setResendMsg(json.error || 'Failed to resend email.');
      } else if (json.dispatch?.status === 'sent') {
        setResendMsg(`Ticket email sent via ${json.dispatch.provider}!`);
      } else if (json.dispatch?.status === 'logged_preview') {
        setResendMsg(
          'Email saved to Admin Preview Vault (SMTP/Resend keys not configured yet).'
        );
      } else {
        setResendMsg(json.dispatch?.error || 'Delivery issue recorded.');
      }
    } catch {
      setResendMsg('Network error while resending email.');
    } finally {
      setResending(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!data?.joinUrl) return;
    await navigator.clipboard.writeText(data.joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8 print-ticket-shell">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="text-sm font-semibold text-ink-secondary hover:text-[#F97316]"
          >
            ← Back to {EVENT_CONFIG.name}
          </Link>

          {data && (
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="secondary"
                onClick={() => window.print()}
                className="py-2 px-4 text-xs sm:text-sm flex items-center gap-2 font-bold"
              >
                <Printer className="size-4 text-[#F97316]" />
                <span>Print / Save PDF Ticket</span>
              </Button>
              <Button
                variant="primary"
                disabled={resending}
                onClick={handleResend}
                className="py-2 px-4 text-xs sm:text-sm flex items-center gap-2 font-bold"
              >
                <Send className="size-4" />
                <span>{resending ? 'Sending...' : 'Email Ticket'}</span>
              </Button>
            </div>
          )}
        </div>

        {resendMsg && (
          <div className="no-print rounded-xl bg-surface-tint border border-[#F97316]/40 px-4 py-3 text-sm font-semibold text-ink-primary flex items-center gap-2">
            <Mail className="size-4 text-[#F97316]" />
            <span>{resendMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-12 text-center">
            <div className="loader mx-auto mb-3" />
            <p className="text-sm text-ink-secondary">
              Loading your E-Ticket...
            </p>
          </div>
        ) : error || !data ? (
          <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-8 text-center">
            <h1 className="font-bold text-2xl text-ink-primary mb-2">
              Ticket Unavailable
            </h1>
            <p className="text-sm text-ink-secondary mb-5">{error}</p>
            <Link href="/dashboard">
              <Button variant="primary">Find Team in Dashboard</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Official Boarding Pass Card */}
            <article className="rounded-3xl border-2 border-ink-primary/70 bg-surface-card overflow-hidden shadow-[0_14px_0_0_#D4A853]">
              {/* Top Black & Saffron Strip */}
              <div className="bg-[#171717] text-[#FFF9F0] px-6 sm:px-8 py-5 border-b-4 border-[#F97316] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <AmdavadLogo
                    className="h-10 w-auto object-contain"
                    width={130}
                    height={42}
                  />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4A853] font-bold">
                      Official Participant Pass
                    </p>
                    <h1 className="font-averta-std font-extrabold text-xl">
                      {EVENT_CONFIG.name}
                    </h1>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11px] uppercase tracking-wider text-[#E8D5B5]">
                    Ticket ID
                  </p>
                  <p className="font-mono font-extrabold text-lg text-[#F97316]">
                    {data.participant.ticketId}
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/55 text-green-800 dark:text-green-200 text-xs font-bold">
                      <CheckCircle2 className="size-3.5" />
                      {data.participant.paymentStatus === 'covered_by_leader'
                        ? 'CONFIRMED (PRE-PAID BY LEADER)'
                        : `PAID ₹${data.participant.ticketAmountInr}`}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase">
                      {data.participant.role === 'leader' &&
                      data.team.maxTeamSize === 1
                        ? 'Solo Hacker'
                        : `${data.participant.role} • Seat ${data.participant.seatNumber}/${data.team.maxTeamSize}`}
                    </span>
                    {data.participant.checkedIn && (
                      <span className="px-3 py-1 rounded-full bg-[#171717] text-[#FFF9F0] text-xs font-bold">
                        CHECKED IN
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-averta-std font-extrabold text-2xl sm:text-3xl text-ink-primary">
                      {data.participant.fullName}
                    </h2>
                    <p className="text-sm text-ink-secondary mt-0.5">
                      {data.participant.organization} •{' '}
                      {data.participant.degreeOrRole}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 text-sm">
                    <div className="rounded-xl bg-surface-page border border-border-subtle p-3">
                      <p className="text-[11px] uppercase font-bold text-ink-muted">
                        Team
                      </p>
                      <p className="font-bold text-ink-primary">
                        {data.team.teamName}
                      </p>
                      <p className="font-mono text-xs text-ink-accent font-bold">
                        {data.team.teamCode}
                      </p>
                    </div>
                    <div className="rounded-xl bg-surface-page border border-border-subtle p-3">
                      <p className="text-[11px] uppercase font-bold text-ink-muted">
                        Track
                      </p>
                      <p className="font-bold text-ink-primary">
                        {data.team.trackTitle}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {data.participant.city}, {data.participant.state}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-ink-secondary pt-1">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Shirt className="size-3.5 text-[#F97316]" />
                      T-Shirt: {data.participant.tshirtSize}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Utensils className="size-3.5 text-[#F97316]" />
                      Meal: {data.participant.dietaryPreference.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <MapPin className="size-3.5 text-[#F97316]" />
                      {data.eventInfo.venue}
                    </span>
                  </div>
                </div>

                {/* QR Code Panel */}
                <div className="md:col-span-4 flex flex-col items-center justify-center rounded-2xl bg-surface-page border-2 border-dashed border-border-gold p-5 text-center">
                  <div className="bg-white p-2 rounded-xl border border-border-subtle shadow-xs">
                    <Image
                      src={data.qrDataUrl}
                      alt={`Check-in QR Code for ${data.participant.ticketId}`}
                      width={190}
                      height={190}
                      unoptimized
                      className="rounded-lg block"
                    />
                  </div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-primary mt-2.5 flex items-center gap-1">
                    <Ticket className="size-3.5 text-[#F97316]" />
                    <span>Scan at Onsite Desk</span>
                  </p>
                  <p className="text-[10px] font-mono text-ink-muted mt-0.5">
                    Ref: {data.participant.paymentOrderId}
                  </p>
                </div>
              </div>

              <GujaratiPattern className="w-full h-4 opacity-70 px-6" />

              {/* Team Roster Strip */}
              <div className="px-6 sm:px-8 py-5 bg-surface-input border-t border-border-subtle">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink-muted mb-2.5">
                  Team Roster ({data.team.claimedSeats} /{' '}
                  {data.team.maxTeamSize})
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.members.map((m) => (
                    <div
                      key={m.ticketId}
                      className="px-3 py-1.5 rounded-xl bg-surface-card border border-border-subtle text-xs"
                    >
                      <span className="font-bold text-ink-primary">
                        {m.fullName}
                      </span>{' '}
                      <span className="text-ink-muted">({m.role})</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            {/* Leader WhatsApp Invite Box (hidden on print) */}
            {data.participant.role === 'leader' &&
              data.team.maxTeamSize > 1 &&
              data.team.claimedSeats < data.team.maxTeamSize && (
                <div className="no-print rounded-3xl border-2 border-[#16A34A]/40 bg-surface-card p-6 space-y-3 shadow-sm">
                  <h3 className="font-bold text-base text-ink-primary flex items-center gap-2">
                    <MessageCircle className="size-5 text-[#16A34A]" />
                    <span>
                      Invite Remaining Teammates (
                      {data.team.maxTeamSize - data.team.claimedSeats} spot(s)
                      left)
                    </span>
                  </h3>
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={data.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-bold"
                    >
                      <MessageCircle className="size-4" />
                      <span>Invite via WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-page border-2 border-ink-primary/70 text-sm font-bold cursor-pointer"
                    >
                      {copied ? (
                        <Check className="size-4 text-[#16A34A]" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                      <span>
                        {copied ? 'Link Copied!' : 'Copy Invite Link'}
                      </span>
                    </button>
                    {data.team.canManageTeam && (
                      <Link href="/dashboard">
                        <Button
                          variant="secondary"
                          className="py-2.5 px-4 text-sm flex items-center gap-2"
                        >
                          <LayoutDashboard className="size-4 text-[#F97316]" />
                          <span>Team Dashboard</span>
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              )}
          </>
        )}
      </div>
    </main>
  );
}
