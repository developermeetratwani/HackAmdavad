'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { preconnect } from 'react-dom';
import Link from 'next/link';
import { DashboardSkeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  HelpCircle,
  Link2,
  LogOut,
  MapPin,
  MousePointerClick,
  PhoneCall,
  RefreshCw,
  Settings,
  Share2,
  Ticket,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { GoogleMark } from '@/components/auth/oauth-marks';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import Button from '@/components/ui/button';
import { DpdpConsentCheckbox } from '@/components/ui/dpdp-consent-checkbox';
import { StyledName } from '@/components/ui/styled-name';
import { EVENT_CONFIG } from '@/config/event';
import type { FirebaseWebConfig } from '@/lib/firebase-config';
import {
  preloadFirebaseAuth,
  signInWithGoogleFirebase,
} from '@/lib/firebase-client';
import { mapOAuthErrorCode, type DirectOAuthStatus } from '@/lib/oauth-shared';
import {
  VOLUNTEER_AVAILABILITY_OPTIONS,
  VOLUNTEER_FAQS,
  VOLUNTEER_PERKS,
  VOLUNTEER_WINGS,
} from '@/config/volunteers';
import { VolunteerAvailability } from '@/types/registration';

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

interface VolunteerDashboardPayload {
  ok: true;
  volunteer: {
    code: string;
    name: string;
    email: string;
    phone: string;
    organization: string;
    roleTitle: string;
    city: string;
    availability: VolunteerAvailability;
    motivation: string;
    active: boolean;
    discountType: string;
    discountValue: number;
    discountLabel: string;
    finalUnitPriceInr: number;
    baseUnitPriceInr: number;
    createdAt: string;
  };
  affiliateUrl: string;
  directRegisterUrl: string;
  whatsappShareUrl: string;
  stats: {
    linkClicks: number;
    referredTeamsCount: number;
    referredParticipantsCount: number;
    referredRevenueInr: number;
    totalDiscountGivenInr: number;
    conversionRatePercent: number;
    referredTeams: ReferredTeamSummary[];
  };
}

type AuthMode = 'login' | 'signup';

const AVAILABILITY_LABELS: Record<VolunteerAvailability, string> = {
  both: 'Campus Outreach + On-Site Finale',
  campus_remote: 'Remote / Campus Outreach Only',
  onsite_ahmedabad: 'On-Site Ahmedabad Finale Shifts',
};

export function VolunteerClient({
  initialCode = '',
  initialTab = 'signup',
  initialFirebaseWebConfig = null,
  directOAuthProviders = { google: false, github: false },
}: {
  initialCode?: string;
  initialTab?: AuthMode;
  initialFirebaseWebConfig?: FirebaseWebConfig | null;
  directOAuthProviders?: DirectOAuthStatus;
}) {
  if (!directOAuthProviders.google && initialFirebaseWebConfig?.authDomain) {
    preconnect(`https://${initialFirebaseWebConfig.authDomain}`);
  }
  if (!directOAuthProviders.google) {
    preconnect('https://identitytoolkit.googleapis.com');
    preconnect('https://apis.google.com');
  }
  preconnect('https://accounts.google.com');

  const [sessionLoading, setSessionLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [selfSignupAllowed, setSelfSignupAllowed] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>(initialTab);

  // Sign in state
  const [loginCode, setLoginCode] = useState(initialCode.toUpperCase());
  const [loginPin, setLoginPin] = useState('');
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [oauthSlowHint, setOauthSlowHint] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Self-signup / application state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupOrg, setSignupOrg] = useState('');
  const [signupCity, setSignupCity] = useState('Ahmedabad');
  const [signupRole, setSignupRole] = useState(VOLUNTEER_WINGS[0].title);
  const [signupAvailability, setSignupAvailability] =
    useState<VolunteerAvailability>('both');
  const [signupMotivation, setSignupMotivation] = useState('');
  const [signupCode, setSignupCode] = useState('');
  const [signupPin, setSignupPin] = useState('');

  // Dashboard state
  const [dashboard, setDashboard] = useState<VolunteerDashboardPayload | null>(
    null
  );
  const [refreshing, setRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'link' | 'code' | null>(null);
  const [dashError, setDashError] = useState<string | null>(null);

  // Self-service profile & PIN editor dialog state
  const profileDialogRef = useRef<HTMLDialogElement | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editOrg, setEditOrg] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editAvailability, setEditAvailability] =
    useState<VolunteerAvailability>('both');
  const [editMotivation, setEditMotivation] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);

  const openProfileEditor = () => {
    if (!dashboard) return;
    setEditName(dashboard.volunteer.name);
    setEditPhone(dashboard.volunteer.phone);
    setEditOrg(dashboard.volunteer.organization);
    setEditRole(dashboard.volunteer.roleTitle);
    setEditCity(dashboard.volunteer.city || 'Ahmedabad');
    setEditAvailability(dashboard.volunteer.availability || 'both');
    setEditMotivation(dashboard.volunteer.motivation || '');
    setCurrentPin('');
    setNewPin('');
    setProfileMessage(null);
    profileDialogRef.current?.showModal();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMessage(null);
    try {
      const payload: Record<string, unknown> = {
        name: editName.trim(),
        phone: editPhone.trim(),
        organization: editOrg.trim(),
        roleTitle: editRole.trim(),
        city: editCity.trim(),
        availability: editAvailability,
        motivation: editMotivation.trim(),
      };
      if (newPin.trim()) {
        payload.currentPin = currentPin.trim();
        payload.newPin = newPin.trim();
      }
      const res = await fetch('/api/volunteers/dashboard', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setProfileMessage(json.error || 'Could not update profile.');
      } else {
        profileDialogRef.current?.close();
        await loadDashboard();
      }
    } catch {
      setProfileMessage('Network error saving profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    setDashError(null);
    try {
      const res = await fetch('/api/volunteers/dashboard', {
        cache: 'no-store',
      });
      const data = (await res.json()) as
        VolunteerDashboardPayload | { ok: false; error?: string };
      if (res.ok && data.ok) {
        setDashboard(data);
        setAuthenticated(true);
      } else {
        if (res.status === 401) {
          setAuthenticated(false);
          setDashboard(null);
        } else {
          setDashError(
            'error' in data && data.error
              ? data.error
              : 'Unable to load volunteer dashboard.'
          );
        }
      }
    } catch {
      setDashError('Network error loading dashboard stats.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!directOAuthProviders.google) {
      void preloadFirebaseAuth(initialFirebaseWebConfig);
    }
  }, [initialFirebaseWebConfig, directOAuthProviders.google]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('oauth_error');
    const mapped = mapOAuthErrorCode(code);
    if (mapped) {
      setOauthError(mapped);
      if (code === 'volunteer_not_found' && selfSignupAllowed) {
        setAuthMode('signup');
        setAuthError(mapped);
      }
      params.delete('oauth_error');
      const nextQuery = params.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`
      );
    }
  }, [selfSignupAllowed]);

  useEffect(() => {
    if (!googleLoading || directOAuthProviders.google) {
      setOauthSlowHint(false);
      return;
    }
    const timer = window.setTimeout(() => setOauthSlowHint(true), 3000);
    return () => window.clearTimeout(timer);
  }, [googleLoading, directOAuthProviders.google]);

  useEffect(() => {
    fetch('/api/volunteers/auth', { cache: 'no-store' })
      .then(
        (r) =>
          r.json() as Promise<{
            ok?: boolean;
            authenticated?: boolean;
            code?: string | null;
            selfSignupAllowed?: boolean;
          }>
      )
      .then(async (data) => {
        const allowSignup = data.selfSignupAllowed !== false;
        setSelfSignupAllowed(allowSignup);
        if (!allowSignup) {
          setAuthMode('login');
        }
        if (data.authenticated) {
          window.location.href = '/volunteer/dashboard';
          return;
        }
      })
      .catch(() => {})
      .finally(() => setSessionLoading(false));
  }, [loadDashboard]);

  const handleVolunteerGoogleLogin = async () => {
    setOauthError(null);
    setAuthError(null);

    if (directOAuthProviders.google) {
      setGoogleLoading(true);
      window.location.assign(
        '/api/auth/oauth/google?intent=volunteer&next=/volunteer/dashboard'
      );
      return;
    }

    const popupPromise = signInWithGoogleFirebase(
      initialFirebaseWebConfig,
      'Email / Volunteer Code + Password'
    );
    setGoogleLoading(true);
    try {
      const popup = await popupPromise;
      if (!popup.ok) {
        setOauthError(popup.error);
        return;
      }
      const res = await fetch('/api/volunteers/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: popup.idToken }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        notRegistered?: boolean;
        email?: string;
        name?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        if (json.notRegistered && json.email && selfSignupAllowed) {
          setSignupEmail(json.email);
          if (json.name && !signupName) {
            setSignupName(json.name);
          }
          setAuthMode('signup');
          setAuthError(
            json.error ||
              'No volunteer account found for this Google email. Complete your application below.'
          );
          return;
        }
        setOauthError(json.error || 'Could not sign in with Google.');
        return;
      }
      window.location.href = '/volunteer/dashboard';
    } catch {
      setOauthError('Network error during Google sign-in.');
    } finally {
      setGoogleLoading(false);
    }
  };

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setInterval(() => {
      setOtpCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  const handleSendVolunteerOtp = async () => {
    setAuthError(null);
    setOauthError(null);
    setOtpNotice(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/volunteers/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', email: otpEmail.trim() }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Could not send login code.');
        return;
      }
      setOtpSent(true);
      setOtpCooldown(60);
      setOtpNotice(
        json.message ||
          '6-digit login code sent from team@amdavadhacks.com. Check your inbox and spam folder.'
      );
    } catch {
      setAuthError('Network error sending login code.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleVerifyVolunteerOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setOauthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/volunteers/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          email: otpEmail.trim(),
          otp: otpCode.trim(),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Invalid login code.');
        return;
      }
      window.location.href = '/volunteer/dashboard';
    } catch {
      setAuthError('Network error verifying login code.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/volunteers/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          identifier: loginCode.trim(),
          pin: loginPin,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Invalid coupon code or passcode.');
      } else {
        setLoginPin('');
        window.location.href = '/volunteer/dashboard';
        return;
      }
    } catch {
      setAuthError('Network error signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/volunteers/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: signupName.trim(),
          email: signupEmail.trim(),
          phone: signupPhone.trim(),
          organization: signupOrg.trim() || 'Amdavad Hacks Volunteer',
          roleTitle: signupRole.trim() || VOLUNTEER_WINGS[0].title,
          city: signupCity.trim() || 'Ahmedabad',
          availability: signupAvailability,
          motivation: signupMotivation.trim(),
          code: signupCode.trim().toUpperCase(),
          pin: signupPin,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Could not create volunteer code.');
      } else {
        setSignupPin('');
        window.location.href = '/volunteer/dashboard';
        return;
      }
    } catch {
      setAuthError('Network error creating volunteer account.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/volunteers/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setAuthenticated(false);
    setDashboard(null);
  };

  const handleCopy = async (text: string, type: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(type);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleSelectWing = (wingTitle: string) => {
    setSignupRole(wingTitle);
    if (selfSignupAllowed) {
      setAuthMode('signup');
    }
    const formEl = document.getElementById('volunteer-portal-card');
    if (formEl && window.innerWidth < 1024) {
      formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const normalizedPreviewCode = signupCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8 relative overflow-hidden">
      {/* Subtle Heritage Jali Watermark */}
      <div
        className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 opacity-[0.07] sm:opacity-[0.10]"
        aria-hidden="true"
      >
        <SidiSaiyyedJali
          className="w-[min(88vw,340px)] sm:w-[500px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
          animate={false}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>Back to {EVENT_CONFIG.name}</span>
          </Link>

          {authenticated && dashboard && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 border-ink-primary/70 bg-surface-card text-xs font-bold text-ink-primary cursor-pointer hover:bg-[#FEF3C7]"
            >
              <LogOut className="size-3.5" />
              <span>Sign Out ({dashboard.volunteer.code})</span>
            </button>
          )}
        </div>

        {/* Hero Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <AmdavadLogo
            className="h-14 w-auto object-contain mx-auto mb-3"
            width={200}
            height={68}
          />
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-surface-tint text-ink-accent border border-[#F97316]/35 text-xs font-bold uppercase tracking-widest mb-3">
            Volunteers &amp; Campus Ambassadors
          </span>
          <h1 className="font-grutch-shaded text-3xl sm:text-5xl text-ink-primary mb-3">
            Volunteer Crew &amp;{' '}
            <span className="text-[#F97316]">Affiliates</span>
          </h1>
          <p className="font-averta-std text-sm sm:text-base text-ink-secondary leading-relaxed">
            Help run Ahmedabad’s flagship student-led hybrid hackathon. Join an
            on-site operations wing, represent {EVENT_CONFIG.shortName} on your
            campus, and unlock your instant{' '}
            <code className="font-mono text-xs bg-surface-tint px-1.5 py-0.5 rounded font-bold text-ink-accent">
              /r/CODE
            </code>{' '}
            affiliate link and leaderboard once approved by organizers.
          </p>
          {!authenticated && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                  setOauthError(null);
                  document
                    .getElementById('volunteer-portal-card')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#F97316] text-white text-sm font-extrabold border-2 border-ink-primary/70 shadow-[0_3px_0_0_#171717] cursor-pointer hover:bg-[#ea580c]"
              >
                <span>Volunteer Login</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError(null);
                  setOauthError(null);
                  document
                    .getElementById('volunteer-portal-card')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-surface-card text-ink-primary text-sm font-extrabold border-2 border-border-gold cursor-pointer hover:border-[#F97316]"
              >
                <UserPlus className="size-4" />
                <span>Apply as Volunteer</span>
              </button>
            </div>
          )}
        </div>

        <GujaratiPattern className="w-full h-5 mb-10 opacity-75" />

        {/* Program Perks Row */}
        <section aria-labelledby="volunteer-perks-heading" className="mb-10">
          <h2 id="volunteer-perks-heading" className="sr-only">
            Volunteer Perks and Benefits
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {VOLUNTEER_PERKS.map((perk, idx) => (
              <div
                key={perk.id}
                className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5 shadow-sm hover:border-[#D4A853] transition-colors"
              >
                <span className="block font-averta-std font-black text-2xl leading-none text-[#F97316] mb-3">
                  0{idx + 1}
                </span>
                <h3 className="font-bold text-sm text-ink-primary mb-1">
                  {perk.title}
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {perk.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Main Content: Loading / Authenticated Command Dashboard / Two-Column Volunteer Application */}
        {sessionLoading ? (
          <DashboardSkeleton label="Loading your volunteer & affiliate portal..." />
        ) : authenticated && dashboard ? (
          <div className="space-y-6">
            {dashError && (
              <div
                role="alert"
                className="rounded-2xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]"
              >
                {dashError}
              </div>
            )}

            {/* Authenticated Header & Share Kit Card */}
            <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 shadow-md">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#171717] text-white font-mono text-xs font-bold">
                      <Ticket className="size-3.5 text-[#F97316]" />
                      <span>{dashboard.volunteer.code}</span>
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                        dashboard.volunteer.active
                          ? 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]'
                          : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]'
                      }`}
                    >
                      {dashboard.volunteer.active
                        ? 'Active Volunteer Code'
                        : 'Paused by Organizer'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-tint border border-border-gold text-xs font-bold text-ink-accent">
                      <Gift className="size-3.5" />
                      <span>
                        {dashboard.volunteer.discountLabel} • ₹
                        {dashboard.volunteer.finalUnitPriceInr}/ticket
                      </span>
                    </span>
                  </div>

                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink-primary">
                    Welcome, {dashboard.volunteer.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-ink-secondary">
                    <span className="font-semibold text-ink-primary">
                      {dashboard.volunteer.roleTitle}
                    </span>
                    <span>• {dashboard.volunteer.organization}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5 text-[#F97316]" />
                      {dashboard.volunteer.city || 'Ahmedabad'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-surface-page border border-border-subtle text-xs font-semibold text-ink-accent">
                      {AVAILABILITY_LABELS[dashboard.volunteer.availability] ||
                        'Campus Outreach + On-Site Finale'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={openProfileEditor}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-border-subtle bg-surface-card text-xs sm:text-sm font-bold text-ink-primary hover:border-[#F97316] cursor-pointer"
                  >
                    <Settings className="size-4 text-[#F97316]" />
                    <span>Edit Profile &amp; PIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadDashboard()}
                    disabled={refreshing}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-border-subtle bg-surface-page text-xs sm:text-sm font-bold text-ink-primary hover:border-[#D4A853] cursor-pointer"
                  >
                    <RefreshCw
                      className={`size-4 ${refreshing ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {refreshing ? 'Refreshing...' : 'Refresh Stats'}
                    </span>
                  </button>
                  <a
                    href={dashboard.whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-ink-primary/70 bg-[#16A34A] text-white text-xs sm:text-sm font-bold shadow-[0_3px_0_0_#171717] hover:brightness-105"
                  >
                    <Share2 className="size-4" />
                    <span>Share on WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Affiliate URL & Coupon Code Copy Boxes */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-border-subtle">
                <div className="md:col-span-2 rounded-2xl border-2 border-border-subtle bg-surface-page p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-accent flex items-center gap-1">
                      <Link2 className="size-3.5" />
                      <span>
                        Your Short Affiliate Link (Auto-Applies Code + Counts
                        Clicks)
                      </span>
                    </p>
                    <p className="font-mono text-xs sm:text-sm font-bold text-ink-primary truncate mt-1">
                      {dashboard.affiliateUrl}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(dashboard.affiliateUrl, 'link')
                    }
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] text-white border-2 border-ink-primary/70 text-xs font-bold cursor-pointer"
                  >
                    {copiedKey === 'link' ? (
                      <Check className="size-4" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                    <span>
                      {copiedKey === 'link' ? 'Link Copied!' : 'Copy Link'}
                    </span>
                  </button>
                </div>

                <div className="rounded-2xl border-2 border-border-subtle bg-surface-page p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-accent">
                      Manual Coupon Code
                    </p>
                    <p className="font-mono text-lg font-extrabold text-ink-primary mt-0.5">
                      {dashboard.volunteer.code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(dashboard.volunteer.code, 'code')
                    }
                    className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-ink-primary/70 bg-surface-card text-xs font-bold cursor-pointer hover:bg-[#FEF9F2]"
                  >
                    {copiedKey === 'code' ? (
                      <Check className="size-4 text-[#16A34A]" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                    <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* KPI Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                  <MousePointerClick className="size-4 text-[#F97316]" />
                  <span>Affiliate Clicks</span>
                </p>
                <p className="text-3xl font-extrabold text-ink-primary mt-2">
                  {dashboard.stats.linkClicks}
                </p>
                <p className="text-xs text-ink-secondary mt-1">
                  Unique link visits
                </p>
              </div>

              <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                  <Users className="size-4 text-[#F97316]" />
                  <span>Teams Referred</span>
                </p>
                <p className="text-3xl font-extrabold text-ink-primary mt-2">
                  {dashboard.stats.referredTeamsCount}
                </p>
                <p className="text-xs text-ink-accent font-semibold mt-1">
                  Confirmed Razorpay registrations
                </p>
              </div>

              <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                  <Ticket className="size-4 text-[#16A34A]" />
                  <span>Hackers Registered</span>
                </p>
                <p className="text-3xl font-extrabold text-ink-primary mt-2">
                  {dashboard.stats.referredParticipantsCount}
                </p>
                <p className="text-xs text-ink-secondary mt-1">
                  Confirmed ticket holders
                </p>
              </div>

              <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                  <TrendingUp className="size-4 text-[#F97316]" />
                  <span>Ticket Revenue</span>
                </p>
                <p className="text-3xl font-extrabold text-[#16A34A] mt-2">
                  ₹{dashboard.stats.referredRevenueInr}
                </p>
                <p className="text-xs text-ink-secondary mt-1">
                  {dashboard.stats.conversionRatePercent}% click-to-team conv.
                  {dashboard.stats.totalDiscountGivenInr > 0 &&
                    ` • ₹${dashboard.stats.totalDiscountGivenInr} saved`}
                </p>
              </div>
            </section>

            {/* Privacy-Safe Referred Teams Table */}
            <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-heading text-xl font-bold text-ink-primary">
                    Confirmed Teams from Your Link / Code
                  </h3>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    Only verified team summaries are displayed; participant
                    phone numbers and email addresses remain private with
                    organizers.
                  </p>
                </div>
              </div>

              {dashboard.stats.referredTeams.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-gold bg-surface-input p-8 text-center">
                  <p className="font-bold text-ink-primary text-sm">
                    No confirmed teams yet under{' '}
                    <span className="font-mono">
                      {dashboard.volunteer.code}
                    </span>
                  </p>
                  <p className="text-xs text-ink-secondary mt-1.5 max-w-md mx-auto">
                    Share your affiliate link in college WhatsApp groups,
                    Discord servers, or posters. Teams appear here right after
                    their Razorpay payment completes.
                  </p>
                </div>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="volunteer-referred-teams-caption"
                  className="ah-table-wrapper"
                >
                  <table className="text-left text-xs sm:text-sm">
                    <caption
                      id="volunteer-referred-teams-caption"
                      className="sr-only"
                    >
                      Confirmed teams attributed to volunteer code{' '}
                      {dashboard.volunteer.code}
                    </caption>
                    <thead className="bg-surface-page border-b-2 border-border-subtle">
                      <tr>
                        <th scope="col" className="p-3 font-bold">
                          Team
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          College / Org
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          Track
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          Seats Claimed
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          Amount Paid
                        </th>
                        <th scope="col" className="p-3 font-bold">
                          Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8D5B5]">
                      {dashboard.stats.referredTeams.map((t) => (
                        <tr
                          key={t.teamCode}
                          className="hover:bg-surface-elevated"
                        >
                          <th
                            scope="row"
                            className="p-3 font-bold text-ink-primary"
                          >
                            <div>{t.teamName}</div>
                            <div className="font-mono text-xs text-ink-accent">
                              {t.teamCode} ({t.participationType})
                            </div>
                          </th>
                          <td className="p-3 text-xs text-ink-secondary">
                            {t.organization}
                          </td>
                          <td className="p-3">{t.trackTitle}</td>
                          <td className="p-3 font-semibold">
                            {t.claimedSeats}/{t.maxTeamSize}
                          </td>
                          <td className="p-3 font-bold text-[#16A34A]">
                            ₹{t.totalPaidAmountInr}
                          </td>
                          <td className="p-3 text-xs text-ink-muted">
                            {new Date(t.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : (
          /* Two-Column Volunteer Application + Wing Selector */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Organizer Contact Card + Interactive Volunteer Wings */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border-2 border-border-gold bg-[#171717] text-[#FFF9F0] p-6 shadow-lg">
                <div className="flex items-center gap-2.5 text-[#F97316] mb-2">
                  <Users className="size-5" />
                  <span className="text-xs font-bold uppercase tracking-widest">
                    Core Organizing Contacts
                  </span>
                </div>
                <h2 className="font-averta-std font-bold text-xl mb-2">
                  Build Amdavad Hacks With Us
                </h2>
                <p className="font-averta-std text-sm text-[#E8D5B5] leading-relaxed mb-4">
                  Pick a volunteer wing below to pre-select your role, generate
                  your <code className="font-mono text-[#FDE68A]">/r/CODE</code>{' '}
                  link instantly, or call our crew leads directly for campus
                  collaborations.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={EVENT_CONFIG.contact.phoneHref}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F97316] text-white font-semibold text-xs sm:text-sm hover:brightness-105 transition-all"
                  >
                    {EVENT_CONFIG.contact.phoneHref.startsWith('tel:') && (
                      <PhoneCall className="size-4" />
                    )}
                    <span>
                      <StyledName
                        name={EVENT_CONFIG.contact.primaryName}
                        nicknameClassName="font-cursive-script text-[1.4em] font-normal text-[#FFF9F0] ml-1 inline-block leading-none tracking-normal"
                      />
                      : {EVENT_CONFIG.contact.phone}
                    </span>
                  </a>
                  {EVENT_CONFIG.contact.secondaryPhone && (
                    <a
                      href={EVENT_CONFIG.contact.secondaryPhoneHref}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#24211E] border border-border-gold text-[#FFF9F0] font-semibold text-xs sm:text-sm hover:border-[#F97316] transition-all"
                    >
                      <PhoneCall className="size-4 text-[#D4A853]" />
                      <span>
                        <StyledName name={EVENT_CONFIG.contact.secondaryName} />
                        : {EVENT_CONFIG.contact.secondaryPhone}
                      </span>
                    </a>
                  )}
                  {EVENT_CONFIG.contact.tertiaryPhone && (
                    <a
                      href={EVENT_CONFIG.contact.tertiaryPhoneHref}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#24211E] border border-border-gold text-[#FFF9F0] font-semibold text-xs sm:text-sm hover:border-[#F97316] transition-all"
                    >
                      <PhoneCall className="size-4 text-[#D4A853]" />
                      <span>
                        <StyledName name={EVENT_CONFIG.contact.tertiaryName} />:{' '}
                        {EVENT_CONFIG.contact.tertiaryPhone}
                      </span>
                    </a>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="font-bold text-xs uppercase tracking-widest text-ink-accent px-1">
                  Select a Volunteer Wing ({VOLUNTEER_WINGS.length} Roles)
                </h2>
                {VOLUNTEER_WINGS.map((wing) => {
                  const isSelected = signupRole === wing.title;
                  return (
                    <button
                      key={wing.id}
                      type="button"
                      onClick={() => handleSelectWing(wing.title)}
                      className={`w-full text-left rounded-2xl border-2 p-4 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-surface-tint border-[#F97316] shadow-sm'
                          : 'bg-surface-card border-border-subtle hover:border-[#D4A853]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="font-bold text-sm text-ink-primary">
                          {wing.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${
                            isSelected
                              ? 'bg-[#F97316] text-white'
                              : 'bg-surface-page text-ink-accent border border-border-subtle'
                          }`}
                        >
                          {isSelected ? 'Selected' : wing.badge}
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed mb-1.5">
                        {wing.description}
                      </p>
                      <p className="text-[11px] font-semibold text-ink-accent">
                        {wing.commitment}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Application + Affiliate Code Creation / Login Card */}
            <div id="volunteer-portal-card" className="lg:col-span-7">
              <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 shadow-lg">
                {/* Mode Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-surface-page border-2 border-border-subtle mb-6">
                  <button
                    type="button"
                    disabled={!selfSignupAllowed}
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthError(null);
                      setOauthError(null);
                    }}
                    className={`min-h-[48px] py-2.5 px-3 rounded-xl text-sm sm:text-base font-extrabold transition-all ${
                      !selfSignupAllowed
                        ? 'text-[#A89F91] cursor-not-allowed'
                        : authMode === 'signup'
                          ? 'bg-[#F97316] text-white shadow-sm cursor-pointer'
                          : 'text-ink-secondary hover:text-ink-primary cursor-pointer'
                    }`}
                  >
                    Apply / Join Crew
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                      setOauthError(null);
                    }}
                    className={`min-h-[48px] py-2.5 px-3 rounded-xl text-sm sm:text-base font-extrabold transition-all cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-[#F97316] text-white shadow-sm'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    Volunteer Login
                  </button>
                </div>

                {!selfSignupAllowed && (
                  <div className="mb-5 rounded-2xl border border-[#F59E0B] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] font-medium">
                    Public volunteer self-registration is currently paused by
                    organizers. If you received a code &amp; PIN from an
                    organizer, sign in using the tab above.
                  </div>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="mb-5 rounded-2xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs sm:text-sm font-semibold text-[#B91C1C]"
                  >
                    {authError}
                  </div>
                )}

                {authMode === 'signup' && selfSignupAllowed ? (
                  <form onSubmit={handleSignupSubmit} className="space-y-4">
                    <div className="rounded-2xl border border-border-subtle bg-surface-page p-3.5 text-xs text-ink-secondary flex items-start gap-2.5">
                      <CheckCircle2 className="size-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>
                        Submitting creates your volunteer account and opens{' '}
                        <code className="font-mono">/volunteer/dashboard</code>{' '}
                        right away to track your status. Your referral link (
                        <code className="font-mono">/r/CODE</code>), QR code,
                        and leaderboard rank unlock once organizers approve your
                        application.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="vol-reg-name"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          Full Name *
                        </label>
                        <input
                          id="vol-reg-name"
                          type="text"
                          required
                          minLength={2}
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          placeholder="Priya Patel"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle text-sm focus:border-[#F97316] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="vol-reg-email"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          Email Address *
                        </label>
                        <input
                          id="vol-reg-email"
                          type="email"
                          required
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          placeholder="priya@college.edu"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle text-sm focus:border-[#F97316] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="vol-reg-phone"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          WhatsApp / Phone Number *
                        </label>
                        <input
                          id="vol-reg-phone"
                          type="tel"
                          required
                          value={signupPhone}
                          onChange={(e) => setSignupPhone(e.target.value)}
                          placeholder="+91 9876543210"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle text-sm focus:border-[#F97316] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="vol-reg-org"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          College / Tech Community *
                        </label>
                        <input
                          id="vol-reg-org"
                          type="text"
                          required
                          minLength={2}
                          value={signupOrg}
                          onChange={(e) => setSignupOrg(e.target.value)}
                          placeholder="LDCE / DAIICT / Nirma"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle text-sm focus:border-[#F97316] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="vol-reg-city"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          City *
                        </label>
                        <input
                          id="vol-reg-city"
                          type="text"
                          required
                          value={signupCity}
                          onChange={(e) => setSignupCity(e.target.value)}
                          placeholder="Ahmedabad"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle text-sm focus:border-[#F97316] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="vol-reg-role"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          Preferred Volunteer Wing *
                        </label>
                        <select
                          id="vol-reg-role"
                          value={signupRole}
                          onChange={(e) => setSignupRole(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle bg-surface-card text-sm font-medium focus:border-[#F97316] focus:outline-none"
                        >
                          {VOLUNTEER_WINGS.map((w) => (
                            <option key={w.id} value={w.title}>
                              {w.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="vol-reg-availability"
                        className="block text-xs font-bold text-ink-primary mb-1"
                      >
                        Availability &amp; Mode *
                      </label>
                      <select
                        id="vol-reg-availability"
                        value={signupAvailability}
                        onChange={(e) =>
                          setSignupAvailability(
                            e.target.value as VolunteerAvailability
                          )
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle bg-surface-card text-sm font-medium focus:border-[#F97316] focus:outline-none"
                      >
                        {VOLUNTEER_AVAILABILITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="vol-reg-code"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          Choose Coupon / Link Code *
                        </label>
                        <p className="text-[11px] text-ink-muted mb-1">
                          3–20 chars: A-Z, 0-9, _ or -
                        </p>
                        <input
                          id="vol-reg-code"
                          type="text"
                          required
                          minLength={3}
                          maxLength={20}
                          pattern="[A-Za-z0-9_-]{3,20}"
                          value={signupCode}
                          onChange={(e) =>
                            setSignupCode(e.target.value.toUpperCase())
                          }
                          placeholder="PRIYA27"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle font-mono text-sm uppercase focus:border-[#F97316] focus:outline-none"
                        />
                        {normalizedPreviewCode.length >= 3 && (
                          <p className="text-[11px] text-[#16A34A] font-semibold mt-1">
                            Your link: /r/{normalizedPreviewCode}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="vol-reg-pin"
                          className="block text-xs font-bold text-ink-primary mb-1"
                        >
                          Create Dashboard Passcode / PIN *
                        </label>
                        <p className="text-[11px] text-ink-muted mb-1">
                          At least 6 characters to lock your portal
                        </p>
                        <input
                          id="vol-reg-pin"
                          type="password"
                          required
                          minLength={6}
                          value={signupPin}
                          onChange={(e) => setSignupPin(e.target.value)}
                          placeholder="••••••"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle text-sm focus:border-[#F97316] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="vol-reg-motivation"
                        className="block text-xs font-bold text-ink-primary mb-1"
                      >
                        Prior Event / Community Experience (Optional)
                      </label>
                      <textarea
                        id="vol-reg-motivation"
                        rows={2}
                        maxLength={320}
                        value={signupMotivation}
                        onChange={(e) => setSignupMotivation(e.target.value)}
                        placeholder="e.g., GDG on-campus lead, fest organizer, or why you want to join the crew..."
                        className="w-full px-3.5 py-2.5 rounded-xl border-2 border-border-subtle text-sm focus:border-[#F97316] focus:outline-none resize-none"
                      />
                    </div>

                    <DpdpConsentCheckbox id="volunteer-dpdp-consent" />

                    <Button
                      type="submit"
                      variant="primary"
                      disabled={authSubmitting}
                      className="w-full py-3.5 font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <UserPlus className="size-4" />
                      <span>
                        {authSubmitting
                          ? 'Creating Volunteer Account...'
                          : 'Create Account & Open Dashboard'}
                      </span>
                    </Button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-border-subtle bg-surface-page p-3.5 text-xs text-ink-secondary">
                      Already registered as a volunteer? Sign in with Google or
                      your registered email/code and password to open your{' '}
                      <code className="font-mono">/volunteer/dashboard</code>.
                    </div>

                    <button
                      type="button"
                      disabled={googleLoading || authSubmitting}
                      onPointerEnter={() => {
                        if (!directOAuthProviders.google) {
                          void preloadFirebaseAuth(initialFirebaseWebConfig);
                        }
                      }}
                      onFocus={() => {
                        if (!directOAuthProviders.google) {
                          void preloadFirebaseAuth(initialFirebaseWebConfig);
                        }
                      }}
                      onClick={() => void handleVolunteerGoogleLogin()}
                      className="w-full min-h-[50px] px-4 py-3 rounded-xl border-2 border-border-gold bg-surface-page hover:border-[#F97316] text-ink-primary text-sm sm:text-base font-bold flex items-center justify-center gap-3 cursor-pointer shadow-xs transition-all disabled:opacity-60"
                    >
                      <GoogleMark />
                      <span>
                        {googleLoading
                          ? 'Connecting to Google...'
                          : 'Continue with Google'}
                      </span>
                    </button>

                    {oauthSlowHint && googleLoading && (
                      <div
                        role="status"
                        className="rounded-xl bg-amber-50 dark:bg-amber-950/45 border border-amber-300 dark:border-amber-700/70 px-4 py-2.5 text-xs font-medium text-amber-900 dark:text-amber-200"
                      >
                        If the Google popup stays blank or blocked, allow popups
                        for amdavadhacks.com (or lower Shields in Brave /
                        Opera), or sign in with your Email / Volunteer Code and
                        Password below.
                      </div>
                    )}

                    {oauthError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300"
                      >
                        {oauthError}
                      </div>
                    )}

                    <div className="relative flex items-center">
                      <div className="flex-grow border-t border-border-subtle" />
                      <span className="shrink-0 mx-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        no popup — sign in via email code or password
                      </span>
                      <div className="flex-grow border-t border-border-subtle" />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-surface-page p-1 border border-border-subtle">
                      <button
                        type="button"
                        onClick={() => {
                          setLoginMethod('otp');
                          setAuthError(null);
                          setOtpNotice(null);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          loginMethod === 'otp'
                            ? 'bg-[#F97316] text-white'
                            : 'text-ink-secondary hover:text-ink-primary'
                        }`}
                      >
                        Email OTP (Fastest)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginMethod('password');
                          setAuthError(null);
                          setOtpNotice(null);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          loginMethod === 'password'
                            ? 'bg-[#F97316] text-white'
                            : 'text-ink-secondary hover:text-ink-primary'
                        }`}
                      >
                        Code / Password
                      </button>
                    </div>

                    {loginMethod === 'otp' ? (
                      <form
                        onSubmit={handleVerifyVolunteerOtp}
                        className="space-y-4"
                      >
                        <div>
                          <label
                            htmlFor="vol-otp-email"
                            className="block text-xs font-bold text-ink-primary mb-1"
                          >
                            Registered Volunteer Email
                          </label>
                          <div className="flex gap-2">
                            <input
                              id="vol-otp-email"
                              type="email"
                              required
                              autoComplete="email"
                              value={otpEmail}
                              onChange={(e) => {
                                setOtpEmail(e.target.value);
                                if (otpSent) {
                                  setOtpSent(false);
                                  setOtpCode('');
                                  setOtpNotice(null);
                                }
                              }}
                              placeholder="you@college.edu"
                              className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[46px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm focus:border-[#F97316] focus:outline-none"
                            />
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={
                                authSubmitting ||
                                otpCooldown > 0 ||
                                !otpEmail.trim()
                              }
                              onClick={() => void handleSendVolunteerOtp()}
                              className="shrink-0 px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                            >
                              {otpCooldown > 0
                                ? `${otpCooldown}s`
                                : otpSent
                                  ? 'Resend'
                                  : 'Send Code'}
                            </Button>
                          </div>
                        </div>

                        {otpNotice && (
                          <div
                            role="status"
                            className="rounded-xl bg-green-50 dark:bg-green-950/50 border border-green-300 dark:border-green-700/70 px-3.5 py-2.5 text-xs font-semibold text-green-800 dark:text-green-200"
                          >
                            {otpNotice}
                          </div>
                        )}

                        {otpSent && (
                          <>
                            <div>
                              <label
                                htmlFor="vol-otp-code"
                                className="block text-xs font-bold text-ink-primary mb-1"
                              >
                                6-Digit Login Code
                              </label>
                              <input
                                id="vol-otp-code"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                required
                                pattern="[0-9]{6}"
                                maxLength={6}
                                value={otpCode}
                                onChange={(e) =>
                                  setOtpCode(
                                    e.target.value
                                      .replace(/\D/g, '')
                                      .slice(0, 6)
                                  )
                                }
                                placeholder="123456"
                                className="w-full px-3.5 py-2.5 min-h-[46px] rounded-xl border-2 border-border-subtle bg-surface-input text-base font-mono tracking-[0.28em] text-center focus:border-[#F97316] focus:outline-none"
                              />
                            </div>

                            <Button
                              type="submit"
                              variant="primary"
                              disabled={
                                authSubmitting ||
                                googleLoading ||
                                otpCode.length !== 6
                              }
                              className="w-full py-3.5 font-bold text-sm"
                            >
                              {authSubmitting
                                ? 'Verifying...'
                                : 'Verify Code & Open Dashboard'}
                            </Button>
                          </>
                        )}
                      </form>
                    ) : (
                      <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <div>
                          <label
                            htmlFor="vol-login-code"
                            className="block text-xs font-bold text-ink-primary mb-1"
                          >
                            Registered Email or Volunteer Code
                          </label>
                          <input
                            id="vol-login-code"
                            type="text"
                            required
                            minLength={3}
                            maxLength={120}
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            value={loginCode}
                            onChange={(e) => setLoginCode(e.target.value)}
                            placeholder="you@college.edu or LDCE2027"
                            className="w-full px-3.5 py-2.5 min-h-[46px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm focus:border-[#F97316] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="vol-login-pin"
                            className="block text-xs font-bold text-ink-primary mb-1"
                          >
                            Password / Passcode
                          </label>
                          <input
                            id="vol-login-pin"
                            type="password"
                            required
                            minLength={6}
                            value={loginPin}
                            onChange={(e) => setLoginPin(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className="w-full px-3.5 py-2.5 min-h-[46px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm focus:border-[#F97316] focus:outline-none"
                          />
                        </div>

                        <Button
                          type="submit"
                          variant="primary"
                          disabled={authSubmitting || googleLoading}
                          className="w-full py-3.5 font-bold text-sm"
                        >
                          {authSubmitting
                            ? 'Signing in...'
                            : 'Sign In to Volunteer Dashboard'}
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Volunteer Program FAQs */}
        <section aria-labelledby="volunteer-faq-heading" className="mt-14">
          <div className="flex items-center gap-2 mb-5">
            <HelpCircle className="size-5 text-[#F97316]" />
            <h2
              id="volunteer-faq-heading"
              className="font-heading text-2xl font-extrabold text-ink-primary"
            >
              Volunteer &amp; Affiliate FAQs
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {VOLUNTEER_FAQS.map((faq) => (
              <article
                key={faq.question}
                className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5"
              >
                <h3 className="font-bold text-sm text-ink-primary mb-1.5">
                  {faq.question}
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  {faq.answer}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Quick Cross-Navigation Strip */}
        <section className="mt-10 rounded-2xl border-2 border-border-subtle bg-surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-bold text-base text-ink-primary">
              Looking to compete or sponsor instead?
            </h2>
            <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
              Tickets are ₹99/person via Razorpay for Solo &amp; Teams (1–4
              members).
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/register"
              className="px-4 py-2 rounded-xl bg-[#F97316] text-white text-xs sm:text-sm font-bold border-2 border-ink-primary/70"
            >
              Register a Team (₹99)
            </Link>
            <Link
              href="/sponsor"
              className="px-4 py-2 rounded-xl bg-surface-page text-ink-primary text-xs sm:text-sm font-bold border-2 border-border-gold"
            >
              Become a Sponsor
            </Link>
          </div>
        </section>
      </div>

      {/* Native <dialog> Self-Service Volunteer Profile & PIN Editor */}
      <dialog
        ref={profileDialogRef}
        aria-labelledby="vol-profile-dialog-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === profileDialogRef.current) {
            profileDialogRef.current?.close();
          }
        }}
        className="m-auto w-full max-w-lg rounded-3xl border-2 border-border-gold bg-surface-card p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface-page">
          <div>
            <h2
              id="vol-profile-dialog-title"
              className="font-bold text-base text-ink-primary"
            >
              Edit Volunteer Profile &amp; Passcode
            </h2>
            <p className="text-xs text-ink-secondary">
              Code:{' '}
              <span className="font-mono font-bold">
                {dashboard?.volunteer.code}
              </span>
            </p>
          </div>
          <form method="dialog">
            <button
              value="close"
              className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </form>
        </div>

        <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
          {profileMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]"
            >
              {profileMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="prof-name"
                className="block text-xs font-bold mb-1"
              >
                Full Name *
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prof-phone"
                className="block text-xs font-bold mb-1"
              >
                WhatsApp / Phone *
              </label>
              <input
                id="prof-phone"
                type="tel"
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prof-org"
                className="block text-xs font-bold mb-1"
              >
                College / Community *
              </label>
              <input
                id="prof-org"
                type="text"
                required
                minLength={2}
                value={editOrg}
                onChange={(e) => setEditOrg(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prof-city"
                className="block text-xs font-bold mb-1"
              >
                City
              </label>
              <input
                id="prof-city"
                type="text"
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="prof-role"
                className="block text-xs font-bold mb-1"
              >
                Volunteer Wing
              </label>
              <select
                id="prof-role"
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-card text-sm"
              >
                {VOLUNTEER_WINGS.map((w) => (
                  <option key={w.id} value={w.title}>
                    {w.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="prof-avail"
                className="block text-xs font-bold mb-1"
              >
                Availability Mode
              </label>
              <select
                id="prof-avail"
                value={editAvailability}
                onChange={(e) =>
                  setEditAvailability(e.target.value as VolunteerAvailability)
                }
                className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-card text-sm"
              >
                {VOLUNTEER_AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="prof-motivation"
              className="block text-xs font-bold mb-1"
            >
              Experience / Note
            </label>
            <textarea
              id="prof-motivation"
              rows={2}
              maxLength={320}
              value={editMotivation}
              onChange={(e) => setEditMotivation(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm resize-none"
            />
          </div>

          <div className="border-t border-border-subtle pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="prof-cur-pin"
                className="block text-xs font-bold mb-1"
              >
                Current Passcode (to change PIN)
              </label>
              <input
                id="prof-cur-pin"
                type="password"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value)}
                placeholder="Required if setting new PIN"
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prof-new-pin"
                className="block text-xs font-bold mb-1"
              >
                New Passcode (optional, 6+ chars)
              </label>
              <input
                id="prof-new-pin"
                type="password"
                minLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Leave blank to keep current"
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={profileSaving}
            className="w-full py-2.5 text-sm font-bold"
          >
            {profileSaving ? 'Saving Profile...' : 'Save Changes'}
          </Button>
        </form>
      </dialog>
    </main>
  );
}
