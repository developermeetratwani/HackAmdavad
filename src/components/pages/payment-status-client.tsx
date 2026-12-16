'use client';

import React, { useCallback, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  LayoutDashboard,
  MailCheck,
  MessageCircle,
  RefreshCw,
  Share2,
  Ticket,
  XCircle,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';

interface PaymentStatusResponse {
  ok: boolean;
  status: string;
  merchantOrderId: string;
  phonepeTransactionId: string | null;
  purpose: string | null;
  amountInr: number;
  seatsPurchased: number;
  payerName: string;
  payerEmail: string;
  providerMode: string;
  teamCode: string | null;
  ticketId: string | null;
  hasSessionAccess?: boolean;
  hasLeaderAccess?: boolean;
  error?: string | null;
}

interface TeamSummaryResponse {
  ok: boolean;
  joinUrl?: string;
  whatsappUrl?: string;
  team?: {
    teamName: string;
    teamCode: string;
    maxTeamSize: number;
    paidSeats: number;
    claimedSeats: number;
    trackTitle: string;
  };
}

export function PaymentStatusClient({ orderId }: { orderId: string }) {
  const [data, setData] = useState<PaymentStatusResponse | null>(null);
  const [teamMeta, setTeamMeta] = useState<TeamSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const fetchStatus = useCallback(async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `/api/payments/status?orderId=${encodeURIComponent(orderId)}`
      );
      const json = (await res.json()) as PaymentStatusResponse;
      setData(json);

      if (json.status === 'COMPLETED') {
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
        if (json.hasLeaderAccess && json.teamCode) {
          const teamRes = await fetch(
            `/api/team?team=${encodeURIComponent(json.teamCode)}`
          );
          if (teamRes.ok) {
            const teamJson = (await teamRes.json()) as TeamSummaryResponse;
            setTeamMeta(teamJson);
          }
        }
      }
    } catch {
      // handled in UI
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (data?.status !== 'PENDING' && data?.status !== 'INITIATED') return;
    const timer = setInterval(() => {
      fetchStatus();
    }, 3500);
    return () => clearInterval(timer);
  }, [data?.status, fetchStatus]);

  const handleCopyInvite = async () => {
    if (!teamMeta?.joinUrl) return;
    await navigator.clipboard.writeText(teamMeta.joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleNativeShare = async () => {
    if (!teamMeta?.joinUrl || !navigator.share) return;
    await navigator
      .share({
        title: `Join ${teamMeta.team?.teamName} at ${EVENT_CONFIG.name}`,
        text: `Join my team "${teamMeta.team?.teamName}" (${teamMeta.team?.teamCode}) for ${EVENT_CONFIG.name}!`,
        url: teamMeta.joinUrl,
      })
      .catch(() => {});
  };

  if (!orderId) {
    return (
      <main className="min-h-screen bg-[#FFF9F0] pt-28 pb-16 px-4 text-center">
        <div className="max-w-md mx-auto rounded-3xl border-2 border-[#D4A853] bg-white p-8">
          <h1 className="font-bold text-xl text-[#171717] mb-2">
            Missing Payment Order ID
          </h1>
          <p className="text-sm text-[#524a40] mb-5">
            No transaction reference was provided in the URL.
          </p>
          <Link href="/register">
            <Button variant="primary">Go to Registration</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FFF9F0] pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="rounded-3xl border-2 border-[#D4A853] bg-white p-7 sm:p-10 shadow-[0_20px_50px_-18px_rgba(249,115,22,0.28)]">
          <div className="text-center mb-6">
            <AmdavadLogo
              className="h-12 w-auto object-contain mx-auto mb-4"
              width={180}
              height={58}
            />
          </div>

          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="loader mx-auto" />
              <p className="text-sm font-semibold text-[#524a40]">
                Verifying payment with PhonePe...
              </p>
            </div>
          ) : data?.status === 'COMPLETED' ? (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto mb-3 shadow-md">
                  <CheckCircle2 className="size-9" />
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-green-800 text-xs font-bold uppercase tracking-wider">
                  Payment Confirmed • Ticket Issued
                </span>
                <h1 className="font-sketch-block text-3xl text-[#171717]">
                  You’re In,{' '}
                  <span className="text-[#F97316]">
                    {data.payerName.split(' ')[0]}!
                  </span>
                </h1>
                <p className="text-sm text-[#524a40]">
                  Thank you! Your registration for {EVENT_CONFIG.name} is
                  confirmed.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF9F0] border-2 border-[#E8D5B5] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {data.ticketId && (
                  <div>
                    <p className="text-xs font-bold uppercase text-[#73685a]">
                      Your Ticket ID
                    </p>
                    <p className="font-mono font-extrabold text-lg text-[#C2410C]">
                      {data.ticketId}
                    </p>
                  </div>
                )}
                {data.teamCode && (
                  <div>
                    <p className="text-xs font-bold uppercase text-[#73685a]">
                      Team Code
                    </p>
                    <p className="font-mono font-extrabold text-lg text-[#171717]">
                      {data.teamCode}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-bold uppercase text-[#73685a]">
                    Amount Paid
                  </p>
                  <p className="font-bold text-[#171717]">
                    ₹{data.amountInr} ({data.seatsPurchased}{' '}
                    {data.seatsPurchased === 1 ? 'seat' : 'seats'})
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-[#73685a]">
                    PhonePe Ref
                  </p>
                  <p className="font-mono text-xs text-[#524a40] break-all">
                    {data.phonepeTransactionId || data.merchantOrderId}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#FFEDD5]/60 border border-[#F97316]/30 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-[#38332d]">
                <MailCheck className="size-5 text-[#F97316] shrink-0" />
                <span>
                  {data.payerEmail ? (
                    <>
                      Confirmation E-Ticket &amp; QR pass emailed to{' '}
                      <strong>{data.payerEmail}</strong> (also viewable anytime
                      below).
                    </>
                  ) : (
                    <>
                      Your Confirmation E-Ticket &amp; QR pass has been emailed
                      to your registered address. Open the link from your email
                      or sign in via Team Dashboard.
                    </>
                  )}
                </span>
              </div>

              {/* WhatsApp & Invite Link Share Card */}
              {teamMeta?.team &&
                teamMeta.team.maxTeamSize > 1 &&
                teamMeta.joinUrl && (
                  <div className="rounded-2xl border-2 border-[#16A34A]/40 bg-green-50/70 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-averta-std font-extrabold text-base text-[#171717] flex items-center gap-2">
                        <MessageCircle className="size-5 text-[#16A34A]" />
                        <span>Add Teammates via WhatsApp or Link</span>
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-green-300 text-xs font-bold text-green-800">
                        {teamMeta.team.claimedSeats} /{' '}
                        {teamMeta.team.maxTeamSize} Joined
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#38332d]">
                      {teamMeta.team.paidSeats > teamMeta.team.claimedSeats
                        ? `You already pre-paid for ${teamMeta.team.paidSeats - teamMeta.team.claimedSeats} more teammate seat(s)! Share this link so they can fill their details and claim their ticket at ₹0.`
                        : `Share this link so teammates can join "${teamMeta.team.teamName}" and pay their ₹150 ticket.`}
                    </p>

                    <div className="rounded-xl bg-white border border-green-200 px-3 py-2.5 text-xs font-mono text-[#171717] break-all">
                      {teamMeta.joinUrl}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {teamMeta.whatsappUrl && (
                        <a
                          href={teamMeta.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-sm font-bold transition-colors"
                        >
                          <MessageCircle className="size-4" />
                          <span>Share on WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-[#171717] text-[#171717] text-sm font-bold hover:bg-[#FFF9F0] cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="size-4 text-[#16A34A]" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-4" />
                            <span>Copy Invite Link</span>
                          </>
                        )}
                      </button>

                      {typeof navigator !== 'undefined' &&
                        'share' in navigator && (
                          <button
                            type="button"
                            onClick={handleNativeShare}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#D4A853] text-[#171717] text-sm font-semibold cursor-pointer"
                          >
                            <Share2 className="size-4" />
                            <span>Share</span>
                          </button>
                        )}
                    </div>
                  </div>
                )}

              {/* Primary CTAs */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                {data.ticketId && (
                  <Link
                    href={`/ticket/${encodeURIComponent(data.ticketId)}`}
                    className="flex-1"
                  >
                    <Button
                      variant="primary"
                      className="w-full py-3 flex items-center justify-center gap-2 font-bold"
                    >
                      <Ticket className="size-4" />
                      <span>View QR E-Ticket</span>
                    </Button>
                  </Link>
                )}

                {data.hasLeaderAccess && data.teamCode ? (
                  <Link href="/dashboard" className="flex-1">
                    <Button
                      variant="secondary"
                      className="w-full py-3 flex items-center justify-center gap-2 font-bold"
                    >
                      <LayoutDashboard className="size-4 text-[#F97316]" />
                      <span>Open Team Dashboard</span>
                    </Button>
                  </Link>
                ) : !data.hasSessionAccess ? (
                  <Link href="/dashboard" className="flex-1">
                    <Button
                      variant="secondary"
                      className="w-full py-3 flex items-center justify-center gap-2 font-bold"
                    >
                      <LayoutDashboard className="size-4 text-[#F97316]" />
                      <span>Team Dashboard Sign-In</span>
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>
          ) : data?.status === 'PENDING' || data?.status === 'INITIATED' ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <Clock className="size-9" />
              </div>
              <h1 className="font-bold text-2xl text-[#171717]">
                Payment Pending Verification
              </h1>
              <p className="text-sm text-[#524a40] max-w-md mx-auto">
                We are waiting for confirmation from PhonePe for order{' '}
                <code className="font-mono font-bold">{orderId}</code>. This
                page checks automatically every few seconds.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  variant="primary"
                  onClick={fetchStatus}
                  className="py-2.5 px-5 flex items-center gap-2"
                >
                  <RefreshCw className="size-4" />
                  <span>Check Status Now</span>
                </Button>
                {data?.providerMode === 'simulator' && (
                  <Link href={`/pay/sandbox/${encodeURIComponent(orderId)}`}>
                    <Button variant="secondary" className="py-2.5 px-5">
                      Return to Simulator
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
                <XCircle className="size-9" />
              </div>
              <h1 className="font-bold text-2xl text-[#171717]">
                Payment Not Completed
              </h1>
              <p className="text-sm text-[#524a40] max-w-md mx-auto">
                {data?.error ||
                  'Your PhonePe transaction was cancelled or declined. No ticket was issued.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/register">
                  <Button
                    variant="primary"
                    className="py-2.5 px-6 flex items-center gap-2"
                  >
                    <span>Try Registering Again</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="secondary" className="py-2.5 px-6">
                    Return Home
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
