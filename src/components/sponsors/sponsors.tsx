'use client';

import React from 'react';
import { motion } from 'motion/react';
import { SECTION_VIEWPORT, sectionTransition } from '@/lib/motion';
import Link from 'next/link';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import Button from '@/components/ui/button';
import { StyledName } from '@/components/ui/styled-name';
import { SPONSOR_TIERS, sponsorshipConfig } from '@/config/sponsors';

export const Sponsors = () => {
  return (
    <section
      id="sponsors"
      className="py-14 md:py-20 relative overflow-x-clip text-[#F7F0E4]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Heading with Amdavad Hacks Logo */}
        <div className="flex flex-col items-center justify-center mb-10 text-center">
          <AmdavadLogo
            className="h-20 sm:h-24 w-auto object-contain mb-4 drop-shadow-[0_6px_18px_rgba(249,115,22,0.35)]"
            width={280}
            height={96}
          />
          <h2 className="font-normal font-wc-rough-trad text-[#F7F0E4] text-[clamp(2.8rem,5vw,5rem)] leading-none mb-2">
            {sponsorshipConfig.heading}
          </h2>
        </div>

        {/* Sponsorship Invitation Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={SECTION_VIEWPORT}
          transition={sectionTransition()}
          className="max-w-4xl mx-auto rounded-2xl border-2 border-[#D4A853] bg-[#1F1B18] p-7 sm:p-10 text-center shadow-[0_14px_42px_-16px_rgba(249,115,22,0.32)] mb-14"
        >
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#F97316]/15 text-[#FB923C] border border-[#F97316]/40 text-xs font-semibold uppercase tracking-widest mb-4">
            Sponsorships Open • Lineup Coming Soon
          </span>

          <h3 className="font-averta-std font-bold text-[#F7F0E4] text-2xl sm:text-3xl mb-3">
            {sponsorshipConfig.invitationTitle}
          </h3>

          <p className="font-averta-std text-[#D9CBB6] text-sm sm:text-base max-w-2xl mx-auto leading-relaxed mb-7">
            {sponsorshipConfig.invitationDescription}
          </p>

          <div className="flex flex-col items-center gap-5">
            <Link href="/sponsor">
              <Button
                variant="primary"
                className="h-12 px-8 flex items-center justify-center shadow-[0_10px_28px_-8px_rgba(249,115,22,0.55)]"
              >
                <span className="font-semibold text-white text-base">
                  {sponsorshipConfig.ctaLabel}
                </span>
              </Button>
            </Link>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full max-w-4xl">
              <a
                href={sponsorshipConfig.contactHref}
                className="flex flex-col items-center justify-center gap-0.5 px-4 py-3 rounded-xl bg-[#13110F] border border-[#D4A853]/50 text-[#F7F0E4] hover:border-[#F97316] hover:text-[#FB923C] transition-colors text-xs sm:text-sm font-semibold"
              >
                <span className="leading-snug">
                  <StyledName
                    name={sponsorshipConfig.contactName}
                    nicknameClassName="font-cursive-script text-[1.4em] font-normal text-[#FB923C] ml-1 inline-block leading-none tracking-normal"
                  />
                </span>
                <span className="text-xs font-medium text-[#E8D5B5] whitespace-nowrap">
                  {sponsorshipConfig.contactPhone}
                </span>
              </a>

              {sponsorshipConfig.secondaryContactPhone && (
                <a
                  href={sponsorshipConfig.secondaryContactHref}
                  className="flex flex-col items-center justify-center gap-0.5 px-4 py-3 rounded-xl bg-[#13110F] border border-[#D4A853]/50 text-[#F7F0E4] hover:border-[#F97316] hover:text-[#FB923C] transition-colors text-xs sm:text-sm font-semibold"
                >
                  <span className="leading-snug">
                    <StyledName
                      name={sponsorshipConfig.secondaryContactName}
                      nicknameClassName="font-cursive-script text-[1.4em] font-normal text-[#FB923C] ml-1 inline-block leading-none tracking-normal"
                    />
                  </span>
                  <span className="text-xs font-medium text-[#E8D5B5] whitespace-nowrap">
                    {sponsorshipConfig.secondaryContactPhone}
                  </span>
                </a>
              )}

              {sponsorshipConfig.tertiaryContactPhone && (
                <a
                  href={sponsorshipConfig.tertiaryContactHref}
                  className="flex flex-col items-center justify-center gap-0.5 px-4 py-3 rounded-xl bg-[#13110F] border border-[#D4A853]/50 text-[#F7F0E4] hover:border-[#F97316] hover:text-[#FB923C] transition-colors text-xs sm:text-sm font-semibold"
                >
                  <span className="leading-snug">
                    <StyledName
                      name={sponsorshipConfig.tertiaryContactName}
                      nicknameClassName="font-cursive-script text-[1.4em] font-normal text-[#FB923C] ml-1 inline-block leading-none tracking-normal"
                    />
                  </span>
                  <span className="text-xs font-medium text-[#E8D5B5] whitespace-nowrap">
                    {sponsorshipConfig.tertiaryContactPhone}
                  </span>
                </a>
              )}
            </div>
          </div>

          <div className="mt-5">
            <Link
              href="/brochure"
              className="text-xs sm:text-sm font-semibold text-[#E5BC66] hover:text-[#FB923C] underline underline-offset-4 transition-colors"
            >
              View Sponsorship &amp; Event Brochures →
            </Link>
          </div>
        </motion.div>

        {/* Compact Sponsor & Partner Comparison Table */}
        <div className="rounded-2xl border-2 border-[#D4A853]/50 bg-[#1B1815] overflow-hidden shadow-lg">
          <div className="px-5 py-4 border-b border-[#D4A853]/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="font-averta-std font-bold text-[#F7F0E4] text-lg">
                Partnership Tiers Comparison
              </h3>
              <p className="font-averta-std text-xs text-[#D9CBB6]">
                Expected attendance, audience breakdown, and starting prices are
                shared directly on request and in our Sponsorship Brochure.
              </p>
            </div>
            <Link
              href="/brochure"
              className="text-xs font-bold text-[#FB923C] hover:underline shrink-0"
            >
              Download Brochure →
            </Link>
          </div>
          {/* Mobile stacked comparison rows (zero horizontal scroll) */}
          <div className="md:hidden divide-y divide-[#D4A853]/20">
            {SPONSOR_TIERS.map((tier) => (
              <div key={tier.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-averta-std font-bold text-[#F7F0E4] text-base leading-snug">
                      {tier.title}
                    </p>
                    <p className="font-averta-std text-[11px] font-semibold text-[#E5BC66]">
                      Starting Price: On Request
                    </p>
                  </div>
                  <Link
                    href={`/sponsor?tier=${encodeURIComponent(tier.id)}`}
                    className="shrink-0 inline-flex items-center px-3 py-1.5 rounded-lg bg-[#F97316]/15 border border-[#F97316]/50 text-xs font-bold text-[#FB923C] hover:bg-[#F97316] hover:text-white transition-colors"
                  >
                    Enquire →
                  </Link>
                </div>
                <p className="font-averta-std text-xs text-[#D9CBB6] leading-relaxed">
                  {tier.description}
                </p>
                <p className="font-averta-std text-[11px] text-[#E8D5B5]">
                  Audience: Pan-India students &amp; builders
                </p>
              </div>
            ))}
          </div>

          {/* Desktop 5-column comparison table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D4A853]/25 bg-[#13110F] text-[11px] font-bold uppercase tracking-wider text-[#E5BC66]">
                  <th className="py-3 px-5">Tier</th>
                  <th className="py-3 px-4">Key Highlights</th>
                  <th className="py-3 px-4">Audience &amp; Reach</th>
                  <th className="py-3 px-4">Starting Price</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4A853]/15 text-sm">
                {SPONSOR_TIERS.map((tier) => (
                  <tr
                    key={tier.id}
                    className="hover:bg-[#24201C] transition-colors"
                  >
                    <td className="py-3.5 px-5 font-averta-std font-bold text-[#F7F0E4] whitespace-nowrap">
                      {tier.title}
                    </td>
                    <td className="py-3.5 px-4 font-averta-std text-xs sm:text-sm text-[#D9CBB6] max-w-md">
                      {tier.description}
                    </td>
                    <td className="py-3.5 px-4 font-averta-std text-xs text-[#E8D5B5] whitespace-nowrap">
                      Pan-India students &amp; builders
                    </td>
                    <td className="py-3.5 px-4 font-averta-std text-xs font-semibold text-[#E5BC66] whitespace-nowrap">
                      On Request
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <Link
                        href={`/sponsor?tier=${encodeURIComponent(tier.id)}`}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#F97316]/15 border border-[#F97316]/50 text-xs font-bold text-[#FB923C] hover:bg-[#F97316] hover:text-white transition-colors"
                      >
                        Enquire →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
