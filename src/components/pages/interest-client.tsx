'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { sectionTransition } from '@/lib/motion';
import Link from 'next/link';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  Mail,
  School,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';

type ProfileType = 'college' | 'school' | 'professional';

export function InterestClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [profileType, setProfileType] = useState<ProfileType>('college');
  const [organization, setOrganization] = useState('');
  const [professionRole, setProfessionRole] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const organizationLabel =
    profileType === 'college'
      ? 'College / University Name'
      : profileType === 'school'
        ? 'School Name'
        : 'Company / Organization Name';

  const organizationPlaceholder =
    profileType === 'college'
      ? 'e.g., LD College of Engineering, Nirma University'
      : profileType === 'school'
        ? 'e.g., St. Xavier’s High School, Ahmedabad'
        : 'e.g., Tech Studio / Independent';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          profileType,
          organization,
          professionRole,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Something went wrong. Please try again.');
      } else {
        setSubmitted(true);
      }
    } catch {
      setError('Network error while submitting. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-surface-page pt-20 pb-14 px-4 sm:px-8 relative overflow-hidden">
      {/* Subtle Heritage Jali Watermark */}
      <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 opacity-15">
        <SidiSaiyyedJali
          className="w-[520px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
          animate={false}
        />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] transition-colors mb-6"
        >
          <ArrowLeft className="size-4" />
          <span>Back to {EVENT_CONFIG.name}</span>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionTransition()}
          className="rounded-3xl border-2 border-border-gold bg-surface-card p-7 sm:p-10 shadow-[0_20px_50px_-18px_rgba(249,115,22,0.28)]"
        >
          <div className="text-center mb-8">
            <AmdavadLogo
              className="h-14 w-auto object-contain mx-auto mb-3"
              width={200}
              height={68}
            />
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-tint text-ink-accent border border-[#F97316]/35 text-xs font-bold uppercase tracking-widest mb-3">
              <Sparkles className="size-3.5 text-[#F97316]" />
              Early Bird Interest
            </span>
            <h1 className="font-sketch-block text-3xl sm:text-4xl text-ink-primary mb-2">
              Show Your <span className="text-[#F97316]">Interest</span>
            </h1>
            <p className="font-averta-std text-sm sm:text-base text-ink-secondary max-w-lg mx-auto">
              Be the first to hear when registrations open for{' '}
              <span className="font-semibold text-ink-primary">
                {EVENT_CONFIG.name}
              </span>{' '}
              — {EVENT_CONFIG.tagline}
            </p>
          </div>

          <GujaratiPattern className="w-full h-5 mb-7 opacity-75" />

          {submitted ? (
            <div className="text-center py-8 px-4 rounded-2xl bg-surface-page border-2 border-border-gold">
              <div className="w-14 h-14 rounded-full bg-[#F97316] text-white flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="size-8" />
              </div>
              <h2 className="font-averta-std font-bold text-2xl text-ink-primary mb-2">
                Interest Recorded!
              </h2>
              <p className="font-averta-std text-sm sm:text-base text-ink-secondary max-w-md mx-auto mb-6">
                Thank you, <span className="font-semibold">{name}</span>. We
                have saved your early-bird interest for {EVENT_CONFIG.name} and
                will notify <span className="font-semibold">{email}</span> as
                soon as registrations open.
              </p>
              <Link href="/">
                <Button variant="primary" className="py-2.5 px-6 mx-auto">
                  <span className="font-semibold text-white">
                    Return to Home
                  </span>
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name */}
              <div>
                <label
                  htmlFor="name"
                  className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                >
                  Full Name <span className="text-[#F97316]">*</span>
                </label>
                <div className="relative">
                  <User className="size-4 text-[#D4A853] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] transition-colors font-averta-std text-sm"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                >
                  Email Address <span className="text-[#F97316]">*</span>
                </label>
                <div className="relative">
                  <Mail className="size-4 text-[#D4A853] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] transition-colors font-averta-std text-sm"
                  />
                </div>
              </div>

              {/* Profile Type Selector: College / School / Professional */}
              <div>
                <span className="block font-averta-std text-sm font-bold text-ink-primary mb-2">
                  Current Background <span className="text-[#F97316]">*</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'college' as const,
                      label: 'College Student',
                      icon: <GraduationCap className="size-4" />,
                    },
                    {
                      id: 'school' as const,
                      label: 'School Student',
                      icon: <School className="size-4" />,
                    },
                    {
                      id: 'professional' as const,
                      label: 'Professional',
                      icon: <Briefcase className="size-4" />,
                    },
                  ].map((option) => {
                    const active = profileType === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setProfileType(option.id)}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F97316] text-white border-ink-primary/70 shadow-[0_3px_0_0_#171717]'
                            : 'bg-surface-page text-ink-secondary border-border-subtle hover:border-[#D4A853]'
                        }`}
                      >
                        {option.icon}
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* College / School / Organization */}
              <div>
                <label
                  htmlFor="organization"
                  className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                >
                  {organizationLabel} <span className="text-[#F97316]">*</span>
                </label>
                <div className="relative">
                  <Building2 className="size-4 text-[#D4A853] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="organization"
                    type="text"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={organizationPlaceholder}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] transition-colors font-averta-std text-sm"
                  />
                </div>
              </div>

              {/* Optional Role / Degree / Profession */}
              <div>
                <label
                  htmlFor="professionRole"
                  className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                >
                  {profileType === 'professional'
                    ? 'Role / Specialization'
                    : 'Branch / Grade / Area of Interest'}
                </label>
                <input
                  id="professionRole"
                  type="text"
                  value={professionRole}
                  onChange={(e) => setProfessionRole(e.target.value)}
                  placeholder={
                    profileType === 'professional'
                      ? 'e.g., Full-Stack Engineer, AI Researcher'
                      : 'e.g., B.Tech CSE, AI/ML, FinTech'
                  }
                  className="w-full px-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] transition-colors font-averta-std text-sm"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-medium">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="w-full py-3.5 flex items-center justify-center gap-2.5 text-base font-bold"
              >
                <Send className="size-4 text-white" />
                <span className="text-white">
                  {submitting ? 'Submitting...' : 'Submit Interest'}
                </span>
              </Button>
            </form>
          )}
        </motion.div>
      </div>
    </main>
  );
}
