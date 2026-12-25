'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';
import { ProfileType } from '@/types/registration';

type AuthMode = 'login' | 'signup';

export function AuthClient({
  initialMode = 'login',
}: {
  initialMode?: AuthMode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Shared / Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Signup-only fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [profileType, setProfileType] = useState<ProfileType>('college');

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json() as Promise<{ authenticated?: boolean }>)
      .then((data) => {
        if (data.authenticated) {
          router.replace('/portal');
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const endpoint =
        mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? {
              name: name.trim(),
              email: email.trim(),
              password,
              phone: phone.trim(),
              organization: organization.trim(),
              profileType,
            }
          : {
              email: email.trim(),
              password,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !json.ok) {
        setError(
          json.error ||
            (mode === 'signup'
              ? 'Could not create your account.'
              : 'Invalid email or password.')
        );
        return;
      }

      router.replace('/portal');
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
            className="text-xs font-bold text-ink-accent hover:underline"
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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-widest">
              <ShieldCheck className="size-3.5" />
              Hacker Portal Account
            </span>
            <h1 className="font-sketch-block text-3xl text-ink-primary">
              {mode === 'login' ? 'Welcome Back' : 'Create Free Account'}
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary">
              {mode === 'login'
                ? 'Sign in to open your hackathon countdown, registration status, E-Ticket, and project hub.'
                : 'Sign up free to save your spot for email updates, then complete your ₹99 team registration anytime.'}
            </p>
          </div>

          <GujaratiPattern className="w-full h-3 opacity-70" />

          <div
            role="tablist"
            aria-label="Account mode"
            className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-surface-page border border-border-subtle"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all ${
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
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                mode === 'signup'
                  ? 'bg-[#F97316] text-white shadow-sm'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Sign Up (Free)
            </button>
          </div>

          {checking ? (
            <div className="py-8 text-center text-sm font-semibold text-ink-secondary">
              Checking your session...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div className="rounded-2xl bg-surface-page border border-border-subtle p-3 text-xs text-ink-secondary flex items-start gap-2">
                    <CheckCircle2 className="size-4 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>
                      No payment required to create your account. You will
                      receive official hackathon announcements and can pay ₹99
                      when ready.
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-bold text-ink-primary mb-1"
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
                      className="w-full px-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-bold text-ink-primary mb-1"
                >
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="size-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full pl-10 pr-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-bold text-ink-primary mb-1"
                >
                  Password *
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                />
              </div>

              {mode === 'signup' && (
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
                      <option value="professional">Working Professional</option>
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

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="w-full py-3.5 flex items-center justify-center gap-2 font-bold"
              >
                {mode === 'signup' ? (
                  <UserPlus className="size-4" />
                ) : (
                  <KeyRound className="size-4" />
                )}
                <span>
                  {submitting
                    ? mode === 'signup'
                      ? 'Creating Account...'
                      : 'Signing In...'
                    : mode === 'signup'
                      ? 'Create Account & Open Portal'
                      : 'Sign In to Portal'}
                </span>
              </Button>
            </form>
          )}

          <div className="border-t border-border-subtle pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <span>Already paid for a team?</span>
            <Link
              href="/dashboard"
              className="font-bold text-ink-accent hover:underline"
            >
              Open Team Dashboard with Team Code →
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
