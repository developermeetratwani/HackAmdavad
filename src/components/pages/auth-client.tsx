'use client';

import React, { useEffect, useState } from 'react';
import { preconnect } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import Button from '@/components/ui/button';
import { DpdpConsentCheckbox } from '@/components/ui/dpdp-consent-checkbox';
import { EVENT_CONFIG } from '@/config/event';
import type { FirebaseWebConfig } from '@/lib/firebase-config';
import {
  preloadFirebaseAuth,
  signInWithGithubFirebase,
  signInWithGoogleFirebase,
  type OAuthLinkHint,
} from '@/lib/firebase-client';
import { mapOAuthErrorCode, type DirectOAuthStatus } from '@/lib/oauth-shared';
import { ProfileType } from '@/types/registration';

type AuthMode = 'login' | 'signup' | 'reset';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.27-2.09 3.57-5.17 3.57-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.12A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.28A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.6H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.4l4-3.12z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.6l4 3.12c.95-2.85 3.61-4.97 6.75-4.97z"
      />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 shrink-0 fill-current"
      aria-hidden="true"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.13-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

export function AuthClient({
  initialMode = 'login',
  initialEmail = '',
  hasSessionCookie = false,
  initialFirebaseWebConfig = null,
  directOAuthProviders = { google: false, github: false },
}: {
  initialMode?: 'login' | 'signup' | 'reset';
  initialEmail?: string;
  hasSessionCookie?: boolean;
  initialFirebaseWebConfig?: FirebaseWebConfig | null;
  directOAuthProviders?: DirectOAuthStatus;
}) {
  const needsFirebaseFallback =
    !directOAuthProviders.google || !directOAuthProviders.github;
  if (needsFirebaseFallback && initialFirebaseWebConfig?.authDomain) {
    preconnect(`https://${initialFirebaseWebConfig.authDomain}`);
  }
  if (needsFirebaseFallback) {
    preconnect('https://identitytoolkit.googleapis.com');
    preconnect('https://apis.google.com');
  }
  preconnect('https://accounts.google.com');
  preconnect('https://github.com');

  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [checking, setChecking] = useState(hasSessionCookie);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | null>(
    null
  );
  const [oauthSlowHint, setOauthSlowHint] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [oauthLinkHint, setOauthLinkHint] = useState<OAuthLinkHint | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [emailAlreadyUsed, setEmailAlreadyUsed] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Shared fields
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Signup-only fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [profileType, setProfileType] = useState<ProfileType>('college');

  useEffect(() => {
    if (needsFirebaseFallback) {
      void preloadFirebaseAuth(initialFirebaseWebConfig);
    }
  }, [initialFirebaseWebConfig, needsFirebaseFallback]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('oauth_error');
    const mapped = mapOAuthErrorCode(code);
    if (mapped) {
      setOauthError(mapped);
      params.delete('oauth_error');
      const nextQuery = params.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`
      );
    }
  }, []);

  useEffect(() => {
    if (!oauthLoading || directOAuthProviders[oauthLoading]) {
      setOauthSlowHint(false);
      return;
    }
    const timer = window.setTimeout(() => setOauthSlowHint(true), 3000);
    return () => window.clearTimeout(timer);
  }, [oauthLoading, directOAuthProviders]);

  useEffect(() => {
    if (!hasSessionCookie) return;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json() as Promise<{ authenticated?: boolean }>)
      .then((data) => {
        if (data.authenticated) {
          router.replace('/portal');
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [hasSessionCookie, router]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setOauthError(null);
    setOauthLinkHint(null);
    setError(null);
    setEmailAlreadyUsed(false);
    setStatusMsg(null);
    setOtp('');
    setOtpSent(false);
    setResendCooldown(0);
  };

  const handleOAuthSignIn = async (provider: 'google' | 'github') => {
    const label = provider === 'github' ? 'GitHub' : 'Google';
    setOauthError(null);
    setOauthLinkHint(null);
    setError(null);
    setStatusMsg(null);

    if (directOAuthProviders[provider]) {
      setOauthLoading(provider);
      window.location.assign(
        `/api/auth/oauth/${provider}?intent=user&next=/portal`
      );
      return;
    }

    // Legacy Firebase popup fallback (fires synchronously inside click gesture)
    const popupPromise =
      provider === 'github'
        ? signInWithGithubFirebase(initialFirebaseWebConfig)
        : signInWithGoogleFirebase(initialFirebaseWebConfig);
    setOauthLoading(provider);
    try {
      const popup = await popupPromise;
      if (!popup.ok) {
        setOauthError(popup.error);
        setOauthLinkHint(popup.linkHint || null);
        return;
      }
      const res = await fetch(`/api/auth/${provider}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          provider === 'github'
            ? {
                idToken: popup.idToken,
                githubAccessToken: popup.githubAccessToken,
              }
            : { idToken: popup.idToken }
        ),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!res.ok || !json.ok) {
        setOauthError(json.error || `Could not verify ${label} account.`);
        return;
      }
      router.replace(json.redirectTo || '/portal');
    } catch {
      setOauthError(`Network error during ${label} sign-in.`);
    } finally {
      setOauthLoading(null);
    }
  };

  const handleSendOtp = async (purpose: 'signup' | 'reset') => {
    setSubmitting(true);
    setError(null);
    setEmailAlreadyUsed(false);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          name: purpose === 'signup' ? name.trim() : undefined,
          purpose,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        alreadyExists?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok || !json.ok) {
        if (res.status === 409 && json.alreadyExists) {
          setEmailAlreadyUsed(true);
        }
        setError(json.error || 'Unable to send OTP code.');
        return;
      }
      setOtpSent(true);
      setResendCooldown(60);
      setStatusMsg(
        json.message ||
          '6-digit verification code sent from team@amdavadhacks.com!'
      );
    } catch {
      setError('Network error sending verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    if (mode === 'signup') {
      if (!otpSent) {
        await handleSendOtp('signup');
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
            otp: otp.trim(),
            phone: phone.trim(),
            organization: organization.trim(),
            profileType,
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          redirectTo?: string;
        };
        if (!res.ok || !json.ok) {
          setError(json.error || 'Could not create your account.');
          return;
        }
        router.replace(json.redirectTo || '/portal');
      } catch {
        setError('Network error creating account.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'reset') {
      if (!otpSent) {
        await handleSendOtp('reset');
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            otp: otp.trim(),
            newPassword: password,
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          redirectTo?: string;
        };
        if (!res.ok || !json.ok) {
          setError(json.error || 'Could not reset password.');
          return;
        }
        router.replace(json.redirectTo || '/portal');
      } catch {
        setError('Network error resetting password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // mode === 'login'
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Invalid email or password.');
        return;
      }
      router.replace(json.redirectTo || '/portal');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316]"
          >
            <ArrowLeft className="size-4" />
            <span>Back to {EVENT_CONFIG.name}</span>
          </Link>
          <Link
            href="/volunteer?tab=login"
            className="text-xs sm:text-sm font-bold text-ink-accent hover:underline"
          >
            Volunteer Login →
          </Link>
        </div>

        <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-9 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <AmdavadLogo
              className="h-12 w-auto object-contain mx-auto"
              width={180}
              height={58}
            />
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-widest">
              Hacker Portal Account
            </span>
            <h1 className="font-sketch-block text-3xl text-ink-primary">
              {mode === 'login'
                ? 'Welcome Back'
                : mode === 'signup'
                  ? 'Create Free Account'
                  : 'Reset Password'}
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary">
              {mode === 'login'
                ? 'Sign in to open your hackathon countdown, registration checklist, E-Ticket, and project hub.'
                : mode === 'signup'
                  ? 'Verify your email with a 6-digit OTP from team@amdavadhacks.com — free signup, pay ₹99 anytime.'
                  : 'Enter your email to receive a 6-digit reset OTP from team@amdavadhacks.com.'}
            </p>
          </div>

          <GujaratiPattern className="w-full h-3 opacity-70" />

          {mode !== 'reset' && (
            <div
              role="tablist"
              aria-label="Account mode"
              className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-surface-page border-2 border-border-subtle"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-[52px] py-3 px-4 rounded-xl text-sm sm:text-base font-extrabold cursor-pointer transition-all ${
                  mode === 'login'
                    ? 'bg-[#F97316] text-white shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`min-h-[52px] py-3 px-4 rounded-xl text-sm sm:text-base font-extrabold cursor-pointer transition-all ${
                  mode === 'signup'
                    ? 'bg-[#F97316] text-white shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Sign Up (Free)
              </button>
            </div>
          )}

          {checking ? (
            <div className="py-8 text-center text-sm font-semibold text-ink-secondary">
              Checking your session...
            </div>
          ) : (
            <div className="space-y-5">
              {/* Google & GitHub Sign-In / Sign-Up Buttons */}
              {mode !== 'reset' && (
                <>
                  <div className="space-y-3">
                    <button
                      type="button"
                      disabled={oauthLoading !== null || submitting}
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
                      onClick={() => void handleOAuthSignIn('google')}
                      className="w-full min-h-[52px] px-4 py-3 rounded-xl border-2 border-border-gold bg-surface-page hover:border-[#F97316] text-ink-primary text-sm sm:text-base font-bold flex items-center justify-center gap-3 cursor-pointer shadow-xs transition-all disabled:opacity-60"
                    >
                      <GoogleMark />
                      <span>
                        {oauthLoading === 'google'
                          ? 'Connecting to Google...'
                          : mode === 'signup'
                            ? 'Sign up with Google'
                            : 'Continue with Google'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={oauthLoading !== null || submitting}
                      onPointerEnter={() => {
                        if (!directOAuthProviders.github) {
                          void preloadFirebaseAuth(initialFirebaseWebConfig);
                        }
                      }}
                      onFocus={() => {
                        if (!directOAuthProviders.github) {
                          void preloadFirebaseAuth(initialFirebaseWebConfig);
                        }
                      }}
                      onClick={() => void handleOAuthSignIn('github')}
                      className="w-full min-h-[52px] px-4 py-3 rounded-xl border-2 border-border-gold bg-[#171717] hover:bg-[#262626] text-[#FFF9F0] text-sm sm:text-base font-bold flex items-center justify-center gap-3 cursor-pointer shadow-xs transition-all disabled:opacity-60"
                    >
                      <GitHubMark />
                      <span>
                        {oauthLoading === 'github'
                          ? 'Connecting to GitHub...'
                          : mode === 'signup'
                            ? 'Sign up with GitHub'
                            : 'Continue with GitHub'}
                      </span>
                    </button>
                  </div>

                  {oauthSlowHint && oauthLoading && (
                    <div
                      role="status"
                      className="rounded-xl bg-amber-50 dark:bg-amber-950/45 border border-amber-300 dark:border-amber-700/70 px-4 py-2.5 text-xs font-medium text-amber-900 dark:text-amber-200"
                    >
                      If a blank popup stays open in Brave or Opera, lower
                      Shields / tracker blocking for amdavadhacks.com, or sign
                      in with Email + OTP below.
                    </div>
                  )}

                  {oauthError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300 space-y-2.5"
                    >
                      <p>{oauthError}</p>
                      {oauthLinkHint && (
                        <button
                          type="button"
                          disabled={oauthLoading !== null || submitting}
                          onClick={() =>
                            void handleOAuthSignIn(
                              oauthLinkHint.suggestedProvider
                            )
                          }
                          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#ea580c] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                        >
                          Sign in with{' '}
                          {oauthLinkHint.suggestedProvider === 'github'
                            ? 'GitHub'
                            : 'Google'}{' '}
                          &amp; Link{' '}
                          {oauthLinkHint.pendingProvider === 'github'
                            ? 'GitHub'
                            : 'Google'}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="relative flex items-center">
                    <div className="flex-grow border-t border-border-subtle" />
                    <span className="shrink-0 mx-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      or continue with email
                    </span>
                    <div className="flex-grow border-t border-border-subtle" />
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && !otpSent && (
                  <>
                    <div className="rounded-2xl bg-surface-page border border-border-subtle p-3 text-xs text-ink-secondary">
                      Step 1: Fill your details to receive a 6-digit email OTP
                      from <strong>team@amdavadhacks.com</strong>.
                    </div>

                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-sm font-bold text-ink-primary mb-1"
                      >
                        Full Name *
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-4 py-3 min-h-[50px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm sm:text-base"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-bold text-ink-primary mb-1"
                  >
                    Email Address *
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    disabled={otpSent}
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full px-4 py-3 min-h-[50px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm sm:text-base disabled:opacity-70"
                  />
                </div>

                {(mode === 'login' ||
                  (mode === 'signup' && !otpSent) ||
                  (mode === 'reset' && otpSent)) && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="auth-password"
                        className="block text-sm font-bold text-ink-primary"
                      >
                        {mode === 'reset' ? 'New Password *' : 'Password *'}
                      </label>
                      {mode === 'login' && (
                        <Link
                          href={
                            email.trim()
                              ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                              : '/forgot-password'
                          }
                          className="text-xs font-bold text-ink-accent hover:underline"
                        >
                          Forgot password?
                        </Link>
                      )}
                    </div>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-4 py-3 min-h-[50px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm sm:text-base"
                    />
                  </div>
                )}

                {mode === 'signup' && !otpSent && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="auth-profile-type"
                        className="block text-xs font-bold text-ink-primary mb-1"
                      >
                        I am a
                      </label>
                      <select
                        id="auth-profile-type"
                        value={profileType}
                        onChange={(e) =>
                          setProfileType(e.target.value as ProfileType)
                        }
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                      >
                        <option value="college">College Student</option>
                        <option value="school">School Student</option>
                        <option value="professional">
                          Working Professional
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-phone"
                        className="block text-xs font-bold text-ink-primary mb-1"
                      >
                        Phone (optional)
                      </label>
                      <input
                        id="auth-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="auth-org"
                        className="block text-xs font-bold text-ink-primary mb-1"
                      >
                        College / School / Company (optional)
                      </label>
                      <input
                        id="auth-org"
                        type="text"
                        maxLength={180}
                        autoComplete="organization"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="e.g. LDCE, Nirma University, DAIICT"
                        className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                      />
                    </div>
                  </div>
                )}

                {otpSent && (mode === 'signup' || mode === 'reset') && (
                  <div className="space-y-2">
                    <label
                      htmlFor="auth-otp"
                      className="block text-sm font-bold text-ink-primary"
                    >
                      6-Digit Email OTP *
                    </label>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="123456"
                      className="w-full px-4 py-3.5 min-h-[54px] rounded-xl border-2 border-[#F97316] bg-surface-input text-center font-mono text-2xl font-extrabold tracking-[0.45em]"
                    />
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtp('');
                          setStatusMsg(null);
                        }}
                        className="font-semibold text-ink-secondary hover:text-ink-primary underline cursor-pointer"
                      >
                        Change email
                      </button>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || submitting}
                        onClick={() =>
                          void handleSendOtp(
                            mode === 'reset' ? 'reset' : 'signup'
                          )
                        }
                        className="inline-flex items-center font-bold text-ink-accent cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {resendCooldown > 0
                          ? `Resend OTP in ${resendCooldown}s`
                          : 'Resend OTP'}
                      </button>
                    </div>
                  </div>
                )}

                {statusMsg && (
                  <div
                    role="status"
                    className="rounded-xl bg-green-50 dark:bg-green-950/50 border border-green-400 dark:border-green-700/70 px-4 py-3 text-xs sm:text-sm font-semibold text-green-900 dark:text-green-200"
                  >
                    {statusMsg}
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300 space-y-2.5"
                  >
                    <p>{error}</p>
                    {emailAlreadyUsed && (
                      <div className="flex flex-wrap gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className="px-3 py-1.5 rounded-lg bg-[#F97316] text-white text-xs font-bold cursor-pointer hover:bg-[#ea580c]"
                        >
                          Sign In Instead
                        </button>
                        <Link
                          href={
                            email.trim()
                              ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                              : '/forgot-password'
                          }
                          className="px-3 py-1.5 rounded-lg bg-surface-card border border-border-gold text-ink-primary text-xs font-bold hover:border-[#F97316]"
                        >
                          Forgot Password? →
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {mode === 'signup' && (
                  <DpdpConsentCheckbox id="auth-dpdp-consent" />
                )}

                <Button
                  type="submit"
                  variant="primary"
                  disabled={submitting || oauthLoading !== null}
                  className="w-full min-h-[54px] py-3.5 flex items-center justify-center text-base font-extrabold"
                >
                  <span>
                    {submitting
                      ? 'Please wait...'
                      : mode === 'login'
                        ? 'Sign In to Portal'
                        : mode === 'signup'
                          ? otpSent
                            ? 'Verify OTP & Create Account'
                            : 'Send 6-Digit Email OTP'
                          : otpSent
                            ? 'Reset Password & Sign In'
                            : 'Send Password Reset OTP'}
                  </span>
                </Button>

                {mode === 'reset' && (
                  <Link
                    href="/login"
                    className="block w-full py-2.5 text-center text-sm font-bold text-ink-secondary hover:text-ink-primary underline"
                  >
                    ← Back to Sign In
                  </Link>
                )}
              </form>
            </div>
          )}

          <div className="border-t border-border-subtle pt-4 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-ink-secondary">
            <span>Already paid for a team?</span>
            <Link
              href="/dashboard"
              className="font-bold text-ink-accent hover:underline"
            >
              Open Team Dashboard →
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
