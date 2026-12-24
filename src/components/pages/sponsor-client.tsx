'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { sectionTransition } from '@/lib/motion';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Handshake,
  Mail,
  MessageSquareHeart,
  Phone,
  PhoneCall,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { StyledName } from '@/components/ui/styled-name';
import { SidiSaiyyedJali } from '@/components/artwork/SidiSaiyyedJali';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';
import { SPONSOR_TIERS } from '@/config/sponsors';

export function SponsorClient() {
  const [contactName, setContactName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [tier, setTier] = useState<string>('Title Sponsor');
  const [howToHelp, setHowToHelp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/sponsor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName,
          organization,
          email,
          phone,
          tier,
          howToHelp,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to submit enquiry. Please try again.');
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
    <main className="min-h-screen bg-surface-page pt-20 pb-16 px-4 sm:px-8 relative overflow-hidden">
      <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 opacity-15">
        <SidiSaiyyedJali
          className="w-[540px] h-auto"
          strokeColor="#D4A853"
          accentColor="#F97316"
          animate={false}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] transition-colors mb-6"
        >
          <ArrowLeft className="size-4" />
          <span>Back to {EVENT_CONFIG.name}</span>
        </Link>

        {/* Header Banner */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <AmdavadLogo
            className="h-14 w-auto object-contain mx-auto mb-3"
            width={200}
            height={68}
          />
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-tint text-ink-accent border border-[#F97316]/35 text-xs font-bold uppercase tracking-widest mb-3">
            <Sparkles className="size-3.5 text-[#F97316]" />
            Partnerships &amp; Sponsorships
          </span>
          <h1 className="font-sketch-block text-3xl sm:text-5xl text-ink-primary mb-3">
            Sponsor <span className="text-[#F97316]">Amdavad Hacks 2027</span>
          </h1>
          <p className="font-averta-std text-sm sm:text-base text-ink-secondary leading-relaxed">
            Partner with Ahmedabad’s student-led hybrid hackathon. Choose a
            sponsorship tier or tell us how your organization would like to
            empower student builders — from tech credits and mentorship to
            gifts, refreshments, and community outreach.
          </p>
        </div>

        <GujaratiPattern className="w-full h-5 mb-10 opacity-75" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Tiers & How Sponsors Help */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border-2 border-border-gold bg-[#171717] text-[#FFF9F0] p-6 shadow-lg">
              <div className="flex items-center gap-2.5 text-[#F97316] mb-2">
                <Handshake className="size-5" />
                <span className="text-xs font-bold uppercase tracking-widest">
                  Direct Organizer Contact
                </span>
              </div>
              <h2 className="font-averta-std font-bold text-xl mb-2">
                Let’s Build Together
              </h2>
              <p className="font-averta-std text-sm text-[#E8D5B5] leading-relaxed mb-4">
                Select any sponsorship tier below to pre-fill the form, or call{' '}
                <span className="font-semibold text-white">
                  <StyledName name={EVENT_CONFIG.contact.primaryName} />
                </span>{' '}
                directly to customize a partnership package.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={EVENT_CONFIG.contact.phoneHref}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F97316] text-white font-semibold text-xs sm:text-sm hover:brightness-105 transition-all"
                >
                  <PhoneCall className="size-4" />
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
                      <StyledName name={EVENT_CONFIG.contact.secondaryName} />:{' '}
                      {EVENT_CONFIG.contact.secondaryPhone}
                    </span>
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {SPONSOR_TIERS.map((item) => {
                const isSelected = tier === item.title;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTier(item.title)}
                    className={`text-left rounded-xl border-2 p-4 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-surface-tint border-[#F97316] shadow-sm'
                        : 'bg-surface-card border-border-subtle hover:border-[#D4A853]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-averta-std font-bold text-ink-primary text-sm sm:text-base">
                        {item.title}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-[#F97316] text-white'
                            : 'bg-surface-page text-[#D4A853] border border-[#D4A853]/50'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                    <p className="font-averta-std text-xs text-ink-secondary leading-relaxed">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Sponsor Enquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={sectionTransition()}
            className="lg:col-span-7 rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-9 shadow-[0_20px_50px_-18px_rgba(249,115,22,0.25)]"
          >
            {submitted ? (
              <div className="text-center py-10 px-4 rounded-2xl bg-surface-page border-2 border-border-gold">
                <div className="w-14 h-14 rounded-full bg-[#F97316] text-white flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="size-8" />
                </div>
                <h2 className="font-averta-std font-bold text-2xl text-ink-primary mb-2">
                  Sponsorship Enquiry Received!
                </h2>
                <p className="font-averta-std text-sm sm:text-base text-ink-secondary max-w-md mx-auto mb-6">
                  Thank you,{' '}
                  <span className="font-semibold">{contactName}</span> (
                  {organization}). Our team has recorded your interest in{' '}
                  <span className="font-semibold text-[#F97316]">{tier}</span>{' '}
                  and will reach out shortly.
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
                <div>
                  <h2 className="font-averta-std font-bold text-2xl text-ink-primary mb-1">
                    Tell Us How You’d Like to Partner
                  </h2>
                  <p className="font-averta-std text-sm text-ink-secondary">
                    Submit your organization’s details and partnership goals.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contactName"
                      className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                    >
                      Your Name <span className="text-[#F97316]">*</span>
                    </label>
                    <div className="relative">
                      <User className="size-4 text-[#D4A853] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="contactName"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Full name"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="organization"
                      className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                    >
                      Company / Organization{' '}
                      <span className="text-[#F97316]">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="size-4 text-[#D4A853] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="organization"
                        type="text"
                        required
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Organization or brand name"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="email"
                      className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                    >
                      Work Email <span className="text-[#F97316]">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="size-4 text-[#D4A853] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                    >
                      Phone / WhatsApp <span className="text-[#F97316]">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="size-4 text-[#D4A853] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 XXXXX XXXXX"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tier"
                    className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                  >
                    Partnership Tier <span className="text-[#F97316]">*</span>
                  </label>
                  <select
                    id="tier"
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary focus:outline-none focus:border-[#F97316] text-sm font-semibold"
                  >
                    {SPONSOR_TIERS.map((t) => (
                      <option key={t.id} value={t.title}>
                        {t.title}
                      </option>
                    ))}
                    <option value="Custom Partnership">
                      Custom Partnership
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="howToHelp"
                    className="block font-averta-std text-sm font-bold text-ink-primary mb-1.5"
                  >
                    How Would You Like to Support Us?{' '}
                    <span className="text-[#F97316]">*</span>
                  </label>
                  <div className="relative">
                    <MessageSquareHeart className="size-4 text-[#D4A853] absolute left-3.5 top-3.5" />
                    <textarea
                      id="howToHelp"
                      rows={4}
                      required
                      value={howToHelp}
                      onChange={(e) => setHowToHelp(e.target.value)}
                      placeholder="Share how your team would like to help — e.g. sponsorship tier, prize gifts, developer credits, refreshments, merchandise, workshops, or mentorship."
                      className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border-subtle bg-surface-input text-ink-primary placeholder:text-[#a39582] focus:outline-none focus:border-[#F97316] text-sm"
                    />
                  </div>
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
                    {submitting
                      ? 'Submitting Enquiry...'
                      : 'Submit Sponsorship Enquiry'}
                  </span>
                </Button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </main>
  );
}
