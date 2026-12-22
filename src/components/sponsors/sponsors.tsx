'use client';

import React from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { Handshake, PhoneCall, Sparkles } from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import Button from '@/components/ui/button';
import { StyledName } from '@/components/ui/styled-name';
import { SPONSOR_TIERS, sponsorshipConfig } from '@/config/sponsors';

export const Sponsors = () => {
  return (
    <div
      id="sponsors"
      className="min-h-screen pb-24 pt-24 relative overflow-x-clip text-[#FFF9F0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Heading with Updated Amdavad Hacks Logo */}
        <div className="flex flex-col items-center justify-center mb-12 text-center">
          <AmdavadLogo
            className="h-20 sm:h-24 w-auto object-contain mb-4 drop-shadow-[0_6px_18px_rgba(249,115,22,0.35)]"
            width={280}
            height={96}
          />
          <h2 className="font-normal font-wc-rough-trad text-[#FFF9F0] text-[clamp(2.8rem,5vw,5rem)] leading-none mb-4">
            {sponsorshipConfig.heading}
          </h2>
        </div>

        {/* Elegant Sponsorship Invitation Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl mx-auto rounded-2xl border-2 border-[#D4A853] bg-[#24211E]/95 p-7 sm:p-10 text-center shadow-[0_12px_40px_-15px_rgba(249,115,22,0.3)] mb-14"
        >
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#F97316]/15 text-[#FB923C] border border-[#F97316]/40 text-xs font-semibold uppercase tracking-widest mb-4">
            <Sparkles className="size-3.5" />
            Sponsorships Open • Lineup Coming Soon
          </span>

          <h3 className="font-averta-std font-bold text-[#FFF9F0] text-2xl sm:text-3xl mb-3">
            {sponsorshipConfig.invitationTitle}
          </h3>

          <p className="font-averta-std text-[#E8D5B5] text-sm sm:text-base max-w-2xl mx-auto leading-relaxed mb-7">
            {sponsorshipConfig.invitationDescription}
          </p>

          <div className="flex flex-col items-center gap-5">
            <Link href="/sponsor">
              <Button
                variant="primary"
                className="h-13 px-9 flex items-center justify-center gap-2.5 shadow-[0_10px_28px_-8px_rgba(249,115,22,0.55)]"
              >
                <Handshake className="size-5 text-white" />
                <span className="font-semibold text-white text-base">
                  {sponsorshipConfig.ctaLabel}
                </span>
              </Button>
            </Link>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl">
              <a
                href={sponsorshipConfig.contactHref}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#171717]/80 border border-[#D4A853]/50 text-[#FFF9F0] hover:border-[#F97316] hover:text-[#FB923C] transition-colors text-sm font-semibold whitespace-nowrap"
              >
                <PhoneCall className="size-4 text-[#D4A853] shrink-0" />
                <span>
                  <StyledName name={sponsorshipConfig.contactName} />:{' '}
                  {sponsorshipConfig.contactPhone}
                </span>
              </a>

              {sponsorshipConfig.secondaryContactPhone && (
                <a
                  href={sponsorshipConfig.secondaryContactHref}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#171717]/80 border border-[#D4A853]/50 text-[#FFF9F0] hover:border-[#F97316] hover:text-[#FB923C] transition-colors text-sm font-semibold whitespace-nowrap"
                >
                  <PhoneCall className="size-4 text-[#D4A853] shrink-0" />
                  <span>
                    <StyledName name={sponsorshipConfig.secondaryContactName} />
                    : {sponsorshipConfig.secondaryContactPhone}
                  </span>
                </a>
              )}
            </div>
          </div>

          <div className="mt-5">
            <Link
              href="/brochure"
              className="text-xs sm:text-sm font-semibold text-[#D4A853] hover:text-[#F97316] underline underline-offset-4 transition-colors"
            >
              View Sponsorship &amp; Event Brochures →
            </Link>
          </div>
        </motion.div>

        {/* Future Sponsor & Partner Tiers Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SPONSOR_TIERS.map((tier, idx) => (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="rounded-xl border border-[#D4A853]/35 bg-[#1C1917] p-6 flex flex-col justify-between hover:border-[#F97316] transition-colors"
            >
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#D4A853] mb-2">
                  {tier.status}
                </span>
                <h3 className="font-averta-std font-bold text-[#FFF9F0] text-lg mb-2 leading-snug">
                  {tier.title}
                </h3>
                <p className="font-averta-std text-[#E8D5B5]/80 text-sm leading-relaxed">
                  {tier.description}
                </p>
              </div>
              <Link
                href="/sponsor"
                className="mt-5 text-left text-xs font-semibold text-[#F97316] hover:underline"
              >
                Enquire for {tier.title} →
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};
