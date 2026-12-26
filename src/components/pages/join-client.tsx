'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CompactCardSkeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import {
  createEmptyParticipant,
  EmailAvailabilityStatus,
  ParticipantFields,
} from '@/components/registration/participant-fields';
import { openRazorpayOrderModal } from '@/components/registration/razorpay-checkout-button';
import Button from '@/components/ui/button';
import { DpdpConsentCheckbox } from '@/components/ui/dpdp-consent-checkbox';
import { EVENT_CONFIG } from '@/config/event';
import { ParticipantFormInput } from '@/types/registration';

interface JoinTeamInfo {
  teamCode: string;
  inviteToken: string;
  teamName: string;
  trackTitle: string;
  leaderName: string;
  leaderOrganization: string;
  maxTeamSize: number;
  paidSeats: number;
  claimedSeats: number;
  prepaidSlotsAvailable: number;
  remainingSlots: number;
  allowSelfPayJoin: boolean;
  ticketPriceInr: number;
  baseTicketPriceInr?: number;
  discountPerSeatInr?: number;
  referralCode?: string | null;
  registrationOpen: boolean;
  members: Array<{
    fullName: string;
    role: string;
    seatNumber: number;
    organization: string;
    degreeOrRole: string;
  }>;
}

export function JoinLookupClient() {
  const router = useRouter();
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGo = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    let cleaned = codeInput.trim();
    if (!cleaned) {
      setError('Please paste an invite link or enter a Team Code.');
      return;
    }
    const match = cleaned.match(/\/join\/([^/?#]+)/i);
    if (match?.[1]) {
      cleaned = match[1];
    }
    router.push(`/join/${encodeURIComponent(cleaned)}`);
  };

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-xl mx-auto">
        <Link
          href="/register"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] mb-6"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Registration</span>
        </Link>

        <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-7 sm:p-10 shadow-xl">
          <div className="text-center mb-6">
            <AmdavadLogo
              className="h-12 w-auto object-contain mx-auto mb-3"
              width={180}
              height={58}
            />
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-widest mb-2">
              Join Existing Team
            </span>
            <h1 className="font-sketch-block text-3xl text-ink-primary">
              Join a <span className="text-[#F97316]">Hackathon Squad</span>
            </h1>
            <p className="text-sm text-ink-secondary mt-2">
              Paste the WhatsApp invite link or Invite Token shared by your Team
              Leader.
            </p>
          </div>

          <form onSubmit={handleGo} className="space-y-4">
            <div>
              <label
                htmlFor="invite-code-input"
                className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
              >
                Invite Link or Invite Token
              </label>
              <input
                id="invite-code-input"
                type="text"
                required
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="https://.../join/... or invite token"
                className="w-full px-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary focus:outline-none focus:border-[#F97316] text-base sm:text-sm"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold">
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3.5 flex items-center justify-center font-bold"
            >
              <span>Continue to Team</span>
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}

export function JoinTeamClient({ inviteCode }: { inviteCode: string }) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [team, setTeam] = useState<JoinTeamInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [member, setMember] = useState<ParticipantFormInput>(
    createEmptyParticipant
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<EmailAvailabilityStatus>({});
  const [claimedTicket, setClaimedTicket] = useState<{
    ticketId: string;
    qrSignature: string;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/join/${encodeURIComponent(inviteCode)}`)
      .then(
        (r) =>
          r.json() as Promise<{
            ok?: boolean;
            team?: JoinTeamInfo;
            error?: string;
          }>
      )
      .then((data) => {
        if (!data.ok || !data.team) {
          setLoadError(data.error || 'Invite link not found.');
        } else {
          setTeam(data.team);
        }
      })
      .catch(() => setLoadError('Unable to load team details.'))
      .finally(() => setLoading(false));
  }, [inviteCode]);

  const handleMemberEmailBlur = async (rawEmail: string) => {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailStatus({});
      return;
    }
    setEmailStatus({ checking: true });
    try {
      const res = await fetch('/api/register/check-availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        emailAvailable?: boolean;
        emailMessage?: string;
      };
      if (res.ok && data.ok && data.emailAvailable === false) {
        setEmailStatus({
          checking: false,
          available: false,
          message:
            data.emailMessage ||
            'This email is already registered. Please use a different email.',
        });
      } else if (res.ok && data.ok) {
        setEmailStatus({ checking: false, available: true });
      } else {
        setEmailStatus({});
      }
    } catch {
      setEmailStatus({});
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;

    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.reportValidity();
      const firstInvalid = formRef.current.querySelector(
        ':invalid'
      ) as HTMLElement | null;
      firstInvalid?.focus();
      return;
    }
    if (emailStatus.available === false) {
      setSubmitError(
        emailStatus.message ||
          'This email is already registered. Please use a different email.'
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      if (team.prepaidSlotsAvailable > 0) {
        const res = await fetch(
          `/api/join/${encodeURIComponent(team.inviteToken)}/claim`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member }),
          }
        );
        const data = (await res.json()) as {
          ok?: boolean;
          ticketId?: string;
          qrSignature?: string;
          error?: string;
        };

        if (!res.ok || !data.ticketId || !data.qrSignature) {
          setSubmitError(data.error || 'Could not claim seat.');
          setSubmitting(false);
          return;
        }

        setClaimedTicket({
          ticketId: data.ticketId,
          qrSignature: data.qrSignature,
        });
        setSubmitting(false);
        return;
      }

      // Self-pay seat via Razorpay
      const res = await fetch(
        `/api/join/${encodeURIComponent(team.inviteToken)}/initiate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ member }),
        }
      );
      const data = (await res.json()) as {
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
        !data.merchantOrderId ||
        !data.razorpayOrderId ||
        !data.amountPaise
      ) {
        setSubmitError(data.error || 'Could not start Razorpay payment.');
        setSubmitting(false);
        return;
      }

      const merchantOrderId = data.merchantOrderId;
      await openRazorpayOrderModal({
        keyId: data.keyId,
        orderId: data.razorpayOrderId,
        merchantOrderId,
        amountPaise: data.amountPaise,
        currency: data.currency || 'INR',
        description: `Join Team ${team.teamName} — ${EVENT_CONFIG.name}`,
        redirectCallback: true,
        prefill: {
          name: member.fullName,
          email: member.email,
          contact: member.phone,
        },
        onSuccess: (result) => {
          window.location.href =
            result.redirectUrl ||
            `/payment/status?orderId=${encodeURIComponent(merchantOrderId)}`;
        },
        onCancel: () => {
          setSubmitError(
            'Payment modal closed before completion. Click Pay to try again.'
          );
          setSubmitting(false);
        },
        onError: (msg) => {
          setSubmitError(msg);
          setSubmitting(false);
        },
      });
    } catch {
      setSubmitError('Network error while joining team.');
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/join"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] mb-6"
        >
          <ArrowLeft className="size-4" />
          <span>Try Another Code</span>
        </Link>

        {loading ? (
          <CompactCardSkeleton label="Loading team invitation..." />
        ) : loadError || !team ? (
          <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-8 text-center">
            <h1 className="font-bold text-2xl text-ink-primary mb-2">
              Team Invite Unavailable
            </h1>
            <p className="text-sm text-ink-secondary mb-5">
              {loadError ||
                'This invite link may have been rotated or expired.'}
            </p>
            <Link href="/register">
              <Button variant="primary">Register New Team</Button>
            </Link>
          </div>
        ) : claimedTicket ? (
          <div className="rounded-3xl border-2 border-[#16A34A] bg-surface-card p-8 sm:p-10 text-center space-y-5 shadow-xl">
            <div className="w-16 h-16 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto">
              <CheckCircle2 className="size-9" />
            </div>
            <h1 className="font-grutch-shaded text-3xl text-ink-primary">
              Welcome to{' '}
              <span className="text-[#F97316]">{team.teamName}!</span>
            </h1>
            <p className="text-sm text-ink-secondary max-w-md mx-auto">
              Your pre-paid seat has been claimed! Confirmation ticket{' '}
              <strong className="font-mono text-ink-accent">
                {claimedTicket.ticketId}
              </strong>{' '}
              has been emailed to <strong>{member.email}</strong>.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href={`/ticket/${encodeURIComponent(claimedTicket.ticketId)}`}
              >
                <Button variant="primary" className="py-3 px-6 font-bold">
                  Open My QR E-Ticket
                </Button>
              </Link>
              <Link href="/">
                <Button variant="secondary" className="py-3 px-6">
                  Back to Event Home
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Team Summary Banner */}
            <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 shadow-md space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-wider mb-2">
                    Team Invitation • {team.teamCode}
                  </span>
                  <h1 className="font-sketch-block text-3xl text-ink-primary">
                    {team.teamName}
                  </h1>
                  <p className="text-sm text-ink-secondary mt-1">
                    Led by <strong>{team.leaderName}</strong> (
                    {team.leaderOrganization}) • Track:{' '}
                    <strong>{team.trackTitle}</strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-surface-page border border-border-subtle px-4 py-3 text-right">
                  <p className="text-xs font-bold uppercase text-ink-muted">
                    Roster Spots
                  </p>
                  <p className="text-xl font-extrabold text-ink-primary">
                    {team.claimedSeats} / {team.maxTeamSize} Filled
                  </p>
                </div>
              </div>

              {/* Current Members Chips */}
              <div className="flex flex-wrap gap-2">
                {team.members.map((m) => (
                  <div
                    key={m.seatNumber}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-page border border-border-subtle text-xs"
                  >
                    <span className="font-bold text-ink-primary">
                      {m.fullName}
                    </span>
                    <span className="text-ink-accent font-semibold uppercase">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>

              {/* Seat Fee Indicator */}
              {team.remainingSlots <= 0 ? (
                <div className="rounded-2xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 p-4 text-sm text-red-800 dark:text-red-200 font-semibold">
                  This team is already full ({team.maxTeamSize}/
                  {team.maxTeamSize} members).
                </div>
              ) : team.prepaidSlotsAvailable > 0 ? (
                <div className="rounded-2xl bg-green-50 dark:bg-green-950/50 border border-green-300 dark:border-green-700/70 p-4 text-sm text-green-900 dark:text-green-200">
                  <div>
                    <strong>Pre-Paid Seat Ready (₹0 Due):</strong> Your Team
                    Leader already paid for {team.prepaidSlotsAvailable} open
                    seat(s). Fill your profile below to claim your official QR
                    ticket immediately!
                  </div>
                </div>
              ) : team.allowSelfPayJoin ? (
                <div className="rounded-2xl bg-[#072654]/[0.05] border border-[#072654]/25 p-4 text-sm text-ink-primary">
                  <div>
                    <strong>
                      Self-Pay Teammate Seat (₹{team.ticketPriceInr}):
                    </strong>{' '}
                    Complete your participant profile below and pay ₹
                    {team.ticketPriceInr} via Razorpay to join{' '}
                    <strong>{team.teamName}</strong>.
                    {(team.discountPerSeatInr ?? 0) > 0 &&
                      team.referralCode && (
                        <span className="block text-xs font-bold text-[#16A34A] mt-1">
                          Referral coupon {team.referralCode} applied: saving ₹
                          {team.discountPerSeatInr} off standard ₹
                          {team.baseTicketPriceInr}!
                        </span>
                      )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/70 p-4 text-sm text-amber-900 dark:text-amber-200">
                  This team currently has no open pre-paid seats and self-pay
                  joining is paused. Ask <strong>{team.leaderName}</strong> to
                  enable open seats or add a seat in their Team Dashboard.
                </div>
              )}
            </div>

            {team.remainingSlots > 0 &&
              (team.prepaidSlotsAvailable > 0 || team.allowSelfPayJoin) && (
                <form
                  ref={formRef}
                  onSubmit={handleJoinSubmit}
                  className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-9 shadow-xl space-y-6"
                >
                  <GujaratiPattern className="w-full h-4 opacity-75" />
                  <h2 className="font-averta-std font-extrabold text-2xl text-ink-primary">
                    Complete Your {EVENT_CONFIG.shortName} Member Profile
                  </h2>

                  <ParticipantFields
                    value={member}
                    onChange={(next) => {
                      if (next.email !== member.email) {
                        setEmailStatus({});
                      }
                      setMember(next);
                    }}
                    roleLabel="Teammate"
                    emailStatus={emailStatus}
                    onEmailBlur={(em) => void handleMemberEmailBlur(em)}
                  />

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold"
                    >
                      {submitError}
                    </div>
                  )}

                  <DpdpConsentCheckbox id="join-dpdp-consent" />

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={submitting}
                      className="py-3.5 px-8 flex items-center gap-2 font-extrabold text-base"
                    >
                      {team.prepaidSlotsAvailable > 0 ? (
                        <span>
                          {submitting
                            ? 'Claiming Ticket...'
                            : 'Claim Pre-Paid Seat (₹0)'}
                        </span>
                      ) : (
                        <span>
                          {submitting
                            ? 'Opening Razorpay...'
                            : `Pay ₹${team.ticketPriceInr} via Razorpay & Join`}
                        </span>
                      )}
                    </Button>
                  </div>
                </form>
              )}
          </div>
        )}
      </div>
    </main>
  );
}
