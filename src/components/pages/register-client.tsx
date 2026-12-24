'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  LayoutDashboard,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Tag,
  Ticket,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import {
  createEmptyParticipant,
  ParticipantFields,
} from '@/components/registration/participant-fields';
import { openRazorpayOrderModal } from '@/components/registration/razorpay-checkout-button';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';
import { tracksConfig } from '@/config/tracks';
import {
  MAX_TEAM_SIZE,
  ParticipantFormInput,
  ParticipationType,
  PaymentModel,
  TICKET_PRICE_INR,
} from '@/types/registration';

export function RegisterClient({
  initialTrackId = '',
  initialReferralCode = '',
  initialRegistrationOpen = true,
}: {
  initialTrackId?: string;
  initialReferralCode?: string;
  initialRegistrationOpen?: boolean;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const [ticketPriceInr, setTicketPriceInr] = useState(TICKET_PRICE_INR);
  const [globalMaxSize, setGlobalMaxSize] = useState(MAX_TEAM_SIZE);
  const [razorpayEnv, setRazorpayEnv] = useState<'test' | 'live'>('test');
  const [registrationOpen, setRegistrationOpen] = useState(
    initialRegistrationOpen
  );

  const [participationType, setParticipationType] =
    useState<ParticipationType>('team');
  const [paymentModel, setPaymentModel] =
    useState<PaymentModel>('leader_pays_all');
  const [maxTeamSize, setMaxTeamSize] = useState<number>(4);
  const [teamName, setTeamName] = useState('');
  const validInitialTrack = tracksConfig.tracks.some(
    (t) => t.id === initialTrackId
  )
    ? initialTrackId
    : tracksConfig.tracks[0]?.id || 'ai';
  const [trackId, setTrackId] = useState(validInitialTrack);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectAbstract, setProjectAbstract] = useState('');
  const [techStack, setTechStack] = useState('');
  const [leader, setLeader] = useState<ParticipantFormInput>(
    createEmptyParticipant
  );

  // Volunteer Referral / Coupon Code state
  const [referralInput, setReferralInput] = useState(initialReferralCode);
  const [appliedReferral, setAppliedReferral] = useState<{
    code: string;
    volunteerName: string;
    organization: string;
    discountPerSeatInr: number;
    finalUnitPriceInr: number;
    discountLabel: string;
  } | null>(null);
  const [referralChecking, setReferralChecking] = useState(false);
  const [referralMessage, setReferralMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateReferralCode = async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!clean) {
      setAppliedReferral(null);
      setReferralMessage(null);
      return;
    }
    setReferralChecking(true);
    setReferralMessage(null);
    try {
      const res = await fetch(
        `/api/volunteers/validate?code=${encodeURIComponent(clean)}`
      );
      const data = (await res.json()) as {
        valid?: boolean;
        code?: string;
        volunteerName?: string;
        organization?: string;
        discountPerSeatInr?: number;
        finalUnitPriceInr?: number;
        discountLabel?: string;
        error?: string;
      };
      if (!res.ok || !data.valid || !data.code) {
        setAppliedReferral(null);
        setReferralMessage(data.error || 'Invalid referral code.');
      } else {
        setAppliedReferral({
          code: data.code,
          volunteerName: data.volunteerName || 'Volunteer',
          organization: data.organization || '',
          discountPerSeatInr: data.discountPerSeatInr || 0,
          finalUnitPriceInr: data.finalUnitPriceInr || ticketPriceInr,
          discountLabel: data.discountLabel || '',
        });
        setReferralInput(data.code);
        setReferralMessage(null);
      }
    } catch {
      setReferralMessage('Could not check code right now.');
    } finally {
      setReferralChecking(false);
    }
  };

  useEffect(() => {
    fetch('/api/config/public')
      .then(
        (r) =>
          r.json() as Promise<{
            ok?: boolean;
            ticketPriceInr?: number;
            maxTeamSize?: number;
            razorpayEnv?: 'test' | 'live';
            registrationOpen?: boolean;
          }>
      )
      .then((data) => {
        if (data.ok) {
          if (data.ticketPriceInr) setTicketPriceInr(data.ticketPriceInr);
          if (data.maxTeamSize) {
            setGlobalMaxSize(data.maxTeamSize);
            setMaxTeamSize((prev) => Math.min(prev, data.maxTeamSize!));
          }
          if (data.razorpayEnv) setRazorpayEnv(data.razorpayEnv);
          if (typeof data.registrationOpen === 'boolean') {
            setRegistrationOpen(data.registrationOpen);
          }
        }
      })
      .catch(() => {});

    if (initialReferralCode) {
      validateReferralCode(initialReferralCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectiveTeamSize = participationType === 'solo' ? 1 : maxTeamSize;
  const seatsToPayNow =
    participationType === 'solo'
      ? 1
      : paymentModel === 'leader_pays_all'
        ? effectiveTeamSize
        : 1;
  const unitPriceAfterDiscount = appliedReferral
    ? appliedReferral.finalUnitPriceInr
    : ticketPriceInr;
  const originalAmountInr = seatsToPayNow * ticketPriceInr;
  const totalAmountInr = seatsToPayNow * unitPriceAfterDiscount;
  const totalDiscountInr = originalAmountInr - totalAmountInr;
  const selectedTrack = tracksConfig.tracks.find((t) => t.id === trackId);

  const goToStep = (nextStep: 1 | 2 | 3) => {
    setError(null);
    setStep(nextStep);
    setTimeout(() => {
      stepHeadingRef.current?.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 30);
  };

  const handleStep1Continue = () => {
    if (teamName.trim().length < 2) {
      setError(
        'Please enter a Team / Solo Hacker name (at least 2 characters).'
      );
      return;
    }
    goToStep(2);
  };

  const handleStep2Continue = (e: React.FormEvent) => {
    e.preventDefault();
    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.reportValidity();
      const firstInvalid = formRef.current.querySelector(
        ':invalid'
      ) as HTMLElement | null;
      firstInvalid?.focus();
      return;
    }
    goToStep(3);
  };

  const handlePayNow = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/register/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participationType,
          paymentModel:
            participationType === 'solo' ? 'leader_pays_all' : paymentModel,
          maxTeamSize: effectiveTeamSize,
          seatsToPayNow,
          teamName: teamName.trim(),
          trackId,
          projectTitle: projectTitle.trim(),
          projectAbstract: projectAbstract.trim(),
          techStack: techStack.trim(),
          referralCode: appliedReferral ? appliedReferral.code : '',
          leader,
        }),
      });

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
        setError(data.error || 'Unable to initiate Razorpay payment.');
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
        description: `${EVENT_CONFIG.name} — ${teamName.trim()}`,
        redirectCallback: true,
        prefill: {
          name: leader.fullName,
          email: leader.email,
          contact: leader.phone,
        },
        onSuccess: (result) => {
          window.location.href =
            result.redirectUrl ||
            `/payment/status?orderId=${encodeURIComponent(merchantOrderId)}`;
        },
        onCancel: () => {
          setError(
            'Payment modal closed before completion. You can click Pay to try again.'
          );
          setSubmitting(false);
        },
        onError: (msg) => {
          setError(msg);
          setSubmitting(false);
        },
      });
    } catch {
      setError('Network error while connecting to Razorpay.');
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8 relative overflow-hidden">
      <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 opacity-15">
        <SidiSaiyyedJali
          className="w-[540px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
          animate={false}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto">
        <div
          className="ah-cascade flex flex-wrap items-center justify-between gap-3 mb-6"
          style={{ '--cascade-delay': '0ms' } as React.CSSProperties}
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>Back to {EVENT_CONFIG.name}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-semibold">
            <Link
              href="/join"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-card border border-border-gold text-ink-primary hover:border-[#F97316] hover:text-[#F97316] transition-colors"
            >
              <UserPlus className="size-3.5 text-[#F97316]" />
              <span>Join via Invite Code</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-card border border-border-gold text-ink-primary hover:border-[#F97316] hover:text-[#F97316] transition-colors"
            >
              <LayoutDashboard className="size-3.5 text-[#F97316]" />
              <span>Team Dashboard</span>
            </Link>
          </div>
        </div>

        {/* Header */}
        <div
          className="ah-cascade text-center mb-8"
          style={{ '--cascade-delay': '70ms' } as React.CSSProperties}
        >
          <AmdavadLogo
            className="h-14 w-auto object-contain mx-auto mb-3"
            width={200}
            height={68}
          />
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-tint text-ink-accent border border-[#F97316]/35 text-xs font-bold uppercase tracking-widest mb-3">
            <Ticket className="size-3.5 text-[#F97316]" />
            Official Hackathon Registration • ₹{ticketPriceInr} / Person
          </span>
          <h1 className="font-sketch-block text-3xl sm:text-5xl text-ink-primary mb-2">
            Register Your <span className="text-[#F97316]">Squad</span>
          </h1>
          <p className="font-averta-std text-sm sm:text-base text-ink-secondary max-w-2xl mx-auto">
            Solo participation &amp; teams of up to {globalMaxSize} builders
            allowed. Pay securely via <strong>Razorpay</strong>, invite
            teammates in 1 tap via <strong>WhatsApp or link</strong>, and get
            instant QR confirmation tickets by email.
          </p>
        </div>

        {/* Progress Stepper */}
        {registrationOpen && (
          <nav
            aria-label="Registration Progress"
            className="ah-cascade max-w-2xl mx-auto mb-8"
            style={{ '--cascade-delay': '150ms' } as React.CSSProperties}
          >
            <ol className="grid grid-cols-3 gap-2 sm:gap-4">
              {[
                { id: 1 as const, label: '1. Team & Track' },
                { id: 2 as const, label: '2. Leader Profile' },
                { id: 3 as const, label: '3. Razorpay Checkout' },
              ].map((item) => {
                const isCurrent = step === item.id;
                const isDone = step > item.id;
                return (
                  <li
                    key={item.id}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`rounded-xl border-2 px-3 py-2.5 text-center text-xs sm:text-sm font-bold transition-all ${
                      isCurrent
                        ? 'bg-[#F97316] text-white border-ink-primary/70 shadow-[0_3px_0_0_#171717]'
                        : isDone
                          ? 'bg-surface-tint text-ink-accent border-[#F97316]'
                          : 'bg-surface-card text-ink-muted border-border-subtle'
                    }`}
                  >
                    {isDone ? '✓ ' : ''}
                    {item.label}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        {!registrationOpen ? (
          <div
            className="ah-cascade max-w-xl mx-auto rounded-3xl border-2 border-border-gold bg-surface-card p-8 text-center shadow-lg"
            style={{ '--cascade-delay': '230ms' } as React.CSSProperties}
          >
            <h2 className="font-averta-std font-bold text-2xl text-ink-primary mb-2">
              Registrations Currently Paused
            </h2>
            <p className="text-sm text-ink-secondary mb-5">
              Organizers have temporarily paused new registrations. You can
              still join an existing team via invite link or reach out to{' '}
              {EVENT_CONFIG.contact.primaryName}.
            </p>
            <Link href="/interest">
              <Button variant="primary">Show Early-Bird Interest</Button>
            </Link>
          </div>
        ) : (
          <div
            className="ah-cascade grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            style={{ '--cascade-delay': '230ms' } as React.CSSProperties}
          >
            {/* Main Form Column */}
            <div className="lg:col-span-8 rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-9 shadow-[0_20px_50px_-18px_rgba(249,115,22,0.22)]">
              <GujaratiPattern className="w-full h-4 mb-6 opacity-75" />

              {step === 1 && (
                <div className="space-y-6">
                  <h2
                    ref={stepHeadingRef}
                    tabIndex={-1}
                    className="font-averta-std font-extrabold text-2xl text-ink-primary focus:outline-none"
                  >
                    Step 1: Participation Type, Team &amp; Track
                  </h2>

                  {/* Solo vs Team */}
                  <fieldset>
                    <legend className="block font-averta-std text-sm font-bold text-ink-primary mb-2.5">
                      Choose Participation Mode{' '}
                      <span className="text-[#F97316]">*</span>
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <label
                        className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                          participationType === 'solo'
                            ? 'bg-surface-page border-[#F97316] shadow-[0_4px_0_0_#F97316]'
                            : 'bg-surface-card border-border-subtle hover:border-[#D4A853]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="participationType"
                          value="solo"
                          checked={participationType === 'solo'}
                          onChange={() => setParticipationType('solo')}
                          className="mt-1 accent-[#F97316]"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-ink-primary">
                            <User className="size-4 text-[#F97316]" />
                            <span>Solo Hacker (1 Person)</span>
                          </div>
                          <p className="text-xs text-ink-secondary mt-1">
                            Compete independently. Single ticket of ₹
                            {ticketPriceInr}.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                          participationType === 'team'
                            ? 'bg-surface-page border-[#F97316] shadow-[0_4px_0_0_#F97316]'
                            : 'bg-surface-card border-border-subtle hover:border-[#D4A853]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="participationType"
                          value="team"
                          checked={participationType === 'team'}
                          onChange={() => setParticipationType('team')}
                          className="mt-1 accent-[#F97316]"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-ink-primary">
                            <Users className="size-4 text-[#F97316]" />
                            <span>Team (2–{globalMaxSize} Builders)</span>
                          </div>
                          <p className="text-xs text-ink-secondary mt-1">
                            Add members via WhatsApp or shareable invite link.
                          </p>
                        </div>
                      </label>
                    </div>
                  </fieldset>

                  {/* Team Size & Payment Model */}
                  {participationType === 'team' && (
                    <div className="rounded-2xl bg-surface-page border-2 border-border-subtle p-5 space-y-5">
                      <div>
                        <span className="block font-averta-std text-sm font-bold text-ink-primary mb-2">
                          Target Team Size (including Team Leader)
                        </span>
                        <div className="grid grid-cols-3 gap-2.5">
                          {[2, 3, 4]
                            .filter((n) => n <= globalMaxSize)
                            .map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setMaxTeamSize(n)}
                                className={`py-2.5 px-3 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer ${
                                  maxTeamSize === n
                                    ? 'bg-[#171717] text-[#FFF9F0] border-ink-primary/70'
                                    : 'bg-surface-card text-ink-secondary border-border-subtle hover:border-[#F97316]'
                                }`}
                              >
                                {n} Members
                              </button>
                            ))}
                        </div>
                      </div>

                      <fieldset className="space-y-2.5">
                        <legend className="block font-averta-std text-sm font-bold text-ink-primary mb-1">
                          How do you want to pay for your team tickets?
                        </legend>

                        <label
                          className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer ${
                            paymentModel === 'leader_pays_all'
                              ? 'bg-surface-card border-[#F97316]'
                              : 'bg-surface-card/70 border-border-subtle'
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentModel"
                            checked={paymentModel === 'leader_pays_all'}
                            onChange={() => setPaymentModel('leader_pays_all')}
                            className="mt-1 accent-[#F97316]"
                          />
                          <div>
                            <p className="text-sm font-bold text-ink-primary">
                              Pay for Full Team Now (₹
                              {effectiveTeamSize * unitPriceAfterDiscount})
                            </p>
                            <p className="text-xs text-ink-secondary">
                              Unlock {effectiveTeamSize} pre-paid seats. Share
                              your WhatsApp/Invite link so teammates fill their
                              details and claim their QR tickets at ₹0.
                            </p>
                          </div>
                        </label>

                        <label
                          className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer ${
                            paymentModel === 'split_per_member'
                              ? 'bg-surface-card border-[#F97316]'
                              : 'bg-surface-card/70 border-border-subtle'
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentModel"
                            checked={paymentModel === 'split_per_member'}
                            onChange={() => setPaymentModel('split_per_member')}
                            className="mt-1 accent-[#F97316]"
                          />
                          <div>
                            <p className="text-sm font-bold text-ink-primary">
                              Pay My ₹{unitPriceAfterDiscount} Now &amp;
                              Teammates Pay Their Own ₹{unitPriceAfterDiscount}
                            </p>
                            <p className="text-xs text-ink-secondary">
                              Lock your team name and Seat #1 for ₹
                              {ticketPriceInr}. Each teammate pays ₹
                              {ticketPriceInr} via Razorpay when joining from
                              your WhatsApp link.
                            </p>
                          </div>
                        </label>
                      </fieldset>
                    </div>
                  )}

                  {/* Team Name & Track */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="teamName"
                        className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
                      >
                        {participationType === 'solo'
                          ? 'Solo Hacker / Handle Name'
                          : 'Team Name'}{' '}
                        <span className="text-[#F97316]">*</span>
                      </label>
                      <p className="text-xs text-ink-muted mb-1.5">
                        Unique identifier shown on leaderboards &amp; tickets
                      </p>
                      <input
                        id="teamName"
                        name="teamName"
                        type="text"
                        required
                        minLength={2}
                        maxLength={60}
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        placeholder={
                          participationType === 'solo'
                            ? 'e.g., AmdavadBuilder'
                            : 'e.g., Stepwell Innovators'
                        }
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary focus:outline-none focus:border-[#F97316] text-base sm:text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="trackId"
                        className="block font-averta-std text-sm font-bold text-ink-primary mb-1"
                      >
                        Innovation Track{' '}
                        <span className="text-[#F97316]">*</span>
                      </label>
                      <p className="text-xs text-ink-muted mb-1.5">
                        You can refine your track later in Team Dashboard
                      </p>
                      <select
                        id="trackId"
                        name="trackId"
                        value={trackId}
                        onChange={(e) => setTrackId(e.target.value)}
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary focus:outline-none focus:border-[#F97316] text-base sm:text-sm"
                      >
                        {tracksConfig.tracks.map((track) => (
                          <option key={track.id} value={track.id}>
                            {track.title} — {track.subtitle}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Volunteer Referral / Coupon Code */}
                  <div className="rounded-2xl bg-surface-page border-2 border-border-subtle p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="referralCode"
                        className="flex items-center gap-1.5 font-averta-std text-sm font-bold text-ink-primary"
                      >
                        <Tag className="size-4 text-[#F97316]" />
                        <span>Volunteer Referral / Coupon Code (Optional)</span>
                      </label>
                      <Link
                        href="/volunteer"
                        className="text-xs font-semibold text-ink-accent hover:underline"
                      >
                        Are you a Volunteer? Get your link →
                      </Link>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        id="referralCode"
                        type="text"
                        autoCorrect="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        value={referralInput}
                        onChange={(e) =>
                          setReferralInput(e.target.value.toUpperCase())
                        }
                        placeholder="e.g., MEET27"
                        className="flex-1 min-w-[160px] px-3.5 py-2.5 min-h-[44px] rounded-xl border-2 border-border-subtle bg-surface-card text-sm font-mono uppercase"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={referralChecking}
                        onClick={() => validateReferralCode(referralInput)}
                        className="py-2 px-5 text-xs font-bold"
                      >
                        {referralChecking ? 'Checking...' : 'Apply Code'}
                      </Button>
                      {appliedReferral && (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedReferral(null);
                            setReferralInput('');
                            setReferralMessage(null);
                          }}
                          className="px-3 py-2 text-xs font-bold text-red-700 dark:text-red-300 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {appliedReferral && (
                      <p className="text-xs font-semibold text-green-800 dark:text-green-200 bg-green-50 dark:bg-green-950/50 border border-green-200 rounded-lg px-3 py-2">
                        ✓ Code <strong>{appliedReferral.code}</strong> applied —
                        Referred by{' '}
                        <strong>{appliedReferral.volunteerName}</strong>
                        {appliedReferral.organization
                          ? ` (${appliedReferral.organization})`
                          : ''}
                        .{' '}
                        {appliedReferral.discountPerSeatInr > 0
                          ? `Discount: ₹${appliedReferral.discountPerSeatInr} off per ticket!`
                          : 'Your registration supports this volunteer.'}
                      </p>
                    )}
                    {referralMessage && (
                      <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                        {referralMessage}
                      </p>
                    )}
                  </div>

                  {/* Optional Project Idea */}
                  <div className="space-y-4 pt-2 border-t border-border-subtle">
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      Optional Project Pitch (Can be updated anytime before
                      Round 1)
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="projectTitle"
                          className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                        >
                          Project Idea Title
                        </label>
                        <input
                          id="projectTitle"
                          type="text"
                          maxLength={120}
                          value={projectTitle}
                          onChange={(e) => setProjectTitle(e.target.value)}
                          placeholder="e.g., Vernacular AI Citizen Assistant"
                          className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary focus:outline-none focus:border-[#F97316] text-base sm:text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="techStack"
                          className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                        >
                          Planned Tech Stack
                        </label>
                        <input
                          id="techStack"
                          type="text"
                          maxLength={200}
                          value={techStack}
                          onChange={(e) => setTechStack(e.target.value)}
                          placeholder="e.g., Next.js, Python, MongoDB, TensorFlow"
                          className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary focus:outline-none focus:border-[#F97316] text-base sm:text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="projectAbstract"
                        className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                      >
                        Short Problem Statement / Idea Summary
                      </label>
                      <textarea
                        id="projectAbstract"
                        rows={3}
                        maxLength={1200}
                        value={projectAbstract}
                        onChange={(e) => setProjectAbstract(e.target.value)}
                        placeholder="Briefly describe what problem you want to tackle..."
                        className="w-full px-3.5 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary focus:outline-none focus:border-[#F97316] text-base sm:text-sm"
                      />
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold"
                    >
                      {error}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button
                      variant="primary"
                      onClick={handleStep1Continue}
                      className="py-3 px-7 flex items-center gap-2 font-bold"
                    >
                      <span>Continue to Leader Profile</span>
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <form
                  ref={formRef}
                  onSubmit={handleStep2Continue}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      ref={stepHeadingRef}
                      tabIndex={-1}
                      className="font-averta-std font-extrabold text-2xl text-ink-primary focus:outline-none"
                    >
                      Step 2:{' '}
                      {participationType === 'solo'
                        ? 'Solo Participant Details'
                        : 'Team Leader Details'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="text-sm font-semibold text-ink-accent hover:underline cursor-pointer"
                    >
                      ← Edit Team &amp; Track
                    </button>
                  </div>

                  <ParticipantFields
                    value={leader}
                    onChange={setLeader}
                    roleLabel={
                      participationType === 'solo'
                        ? 'Participant'
                        : 'Team Leader'
                    }
                  />

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold"
                    >
                      {error}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => goToStep(1)}
                      className="py-3 px-5"
                    >
                      Back
                    </Button>
                    <Button
                      variant="primary"
                      type="submit"
                      className="py-3 px-7 flex items-center gap-2 font-bold"
                    >
                      <span>Review &amp; Proceed to Payment</span>
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </form>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      ref={stepHeadingRef}
                      tabIndex={-1}
                      className="font-averta-std font-extrabold text-2xl text-ink-primary focus:outline-none"
                    >
                      Step 3: Review &amp; Razorpay Checkout
                    </h2>
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="text-sm font-semibold text-ink-accent hover:underline cursor-pointer"
                    >
                      ← Edit Profile
                    </button>
                  </div>

                  <div className="rounded-2xl bg-surface-page border-2 border-border-subtle p-5 space-y-4 text-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs uppercase font-bold text-ink-muted">
                          Team / Handle
                        </p>
                        <p className="font-bold text-ink-primary text-base">
                          {teamName}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {participationType === 'solo'
                            ? 'Solo Participation (1 Ticket)'
                            : `Team up to ${effectiveTeamSize} members`}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase font-bold text-ink-muted">
                          Track
                        </p>
                        <p className="font-bold text-ink-primary text-base">
                          {selectedTrack?.title}
                        </p>
                        {projectTitle && (
                          <p className="text-xs text-ink-secondary truncate">
                            Idea: {projectTitle}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs uppercase font-bold text-ink-muted">
                          Team Leader
                        </p>
                        <p className="font-bold text-ink-primary">
                          {leader.fullName}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {leader.email}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {leader.phone}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase font-bold text-ink-muted">
                          Organization &amp; Logistics
                        </p>
                        <p className="font-bold text-ink-primary">
                          {leader.organization}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {leader.city}, {leader.state} • T-Shirt{' '}
                          {leader.tshirtSize} •{' '}
                          {leader.dietaryPreference.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    {participationType === 'team' && (
                      <div className="rounded-xl bg-surface-tint border border-[#F97316]/40 p-3.5 flex items-start gap-2.5 text-xs text-ink-primary">
                        <MessageCircle className="size-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <div>
                          <strong>Adding Teammates after Payment:</strong>{' '}
                          Immediately after Razorpay confirmation, you’ll
                          receive your unique{' '}
                          <strong>WhatsApp Invite Button</strong> &amp;
                          shareable link so your {effectiveTeamSize - 1}{' '}
                          teammate(s) can join{' '}
                          {paymentModel === 'leader_pays_all'
                            ? 'for ₹0 (pre-paid by you).'
                            : `by paying their own ₹${ticketPriceInr} ticket.`}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Razorpay Checkout Banner */}
                  <div className="rounded-2xl border-2 border-[#072654]/25 bg-[#072654]/[0.04] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#072654] text-white flex items-center justify-center font-extrabold text-lg shrink-0">
                        <CreditCard className="size-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-bold text-ink-primary text-base">
                          Razorpay Secure Checkout
                        </p>
                        <p className="text-xs text-ink-secondary">
                          Pay via UPI, Debit/Credit Card, NetBanking, or Wallet.{' '}
                          {razorpayEnv === 'test' && (
                            <span className="font-semibold text-[#F97316]">
                              (Test Mode active)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-ink-muted mt-1">
                          Using Brave or a strict ad-blocker? Lower Shields for
                          this site if a bank/OTP window stays blank.
                        </p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-xs uppercase font-bold text-ink-muted">
                        Payable Total
                      </p>
                      <p className="text-2xl font-extrabold text-ink-primary flex items-center sm:justify-end">
                        <IndianRupee className="size-5" />
                        {totalAmountInr}
                      </p>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold"
                    >
                      {error}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button
                      variant="secondary"
                      type="button"
                      disabled={submitting}
                      onClick={() => goToStep(2)}
                      className="py-3 px-5"
                    >
                      Back
                    </Button>
                    <Button
                      variant="primary"
                      type="button"
                      disabled={submitting}
                      onClick={handlePayNow}
                      className="py-3.5 px-8 flex items-center gap-2.5 text-base font-extrabold"
                    >
                      <CreditCard className="size-5" />
                      <span>
                        {submitting
                          ? 'Opening Razorpay...'
                          : `Pay ₹${totalAmountInr} via Razorpay`}
                      </span>
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Summary Sidebar */}
            <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <span className="font-averta-std font-extrabold text-base text-ink-primary">
                    Ticket Summary
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-tint text-ink-accent text-xs font-bold">
                    ₹{ticketPriceInr} / person
                  </span>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Mode</span>
                    <span className="font-bold text-ink-primary">
                      {participationType === 'solo'
                        ? 'Solo (1 Seat)'
                        : `Team (up to ${effectiveTeamSize})`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Seats Paying Now</span>
                    <span className="font-bold text-ink-primary">
                      {seatsToPayNow} × ₹{unitPriceAfterDiscount}
                    </span>
                  </div>
                  {appliedReferral && (
                    <div className="flex justify-between text-green-800 dark:text-green-200">
                      <span>Referral ({appliedReferral.code})</span>
                      <span className="font-bold">
                        {totalDiscountInr > 0
                          ? `-₹${totalDiscountInr}`
                          : 'Tracked ✓'}
                      </span>
                    </div>
                  )}
                  {participationType === 'team' && (
                    <div className="flex justify-between">
                      <span className="text-ink-secondary">
                        Teammate Invite
                      </span>
                      <span className="font-semibold text-[#16A34A]">
                        WhatsApp + Link
                      </span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-border-subtle flex justify-between items-baseline">
                    <span className="font-bold text-ink-primary">
                      Total Due Now
                    </span>
                    <span className="text-2xl font-extrabold text-[#F97316]">
                      ₹{totalAmountInr}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 pt-2 border-t border-border-subtle text-xs text-ink-secondary">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="size-4 text-[#F97316] shrink-0" />
                    <span>Instant E-Ticket with unique QR code</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="size-4 text-[#F97316] shrink-0" />
                    <span>Automatic Confirmation Ticket Email</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="size-4 text-[#F97316] shrink-0" />
                    <span>WhatsApp &amp; direct invite link for teammates</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="size-4 text-[#F97316] shrink-0" />
                    <span>Round 1 Online + Round 2 Onsite (Ahmedabad)</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-border-subtle bg-[#171717] text-[#FFF9F0] p-5 text-xs space-y-2">
                <p className="font-bold text-[#D4A853] uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="size-3.5" />
                  Organizers &amp; Support
                </p>
                <p className="text-[#E8D5B5] leading-relaxed">
                  Need help with team registration or Razorpay payments? Reach{' '}
                  <strong>{EVENT_CONFIG.contact.primaryName}</strong> at{' '}
                  <a
                    href={EVENT_CONFIG.contact.phoneHref}
                    className="text-[#F97316] underline"
                  >
                    {EVENT_CONFIG.contact.phone}
                  </a>
                  .
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
