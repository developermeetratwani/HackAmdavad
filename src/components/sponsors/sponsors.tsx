'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  cardTransition,
  SECTION_VIEWPORT,
  sectionTransition,
} from '@/lib/motion';
import Link from 'next/link';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import Button from '@/components/ui/button';
import { StyledName } from '@/components/ui/styled-name';
import { SPONSOR_TIERS, sponsorshipConfig } from '@/config/sponsors';

export const Sponsors = ({ compact = false }: { compact?: boolean }) => {
  if (compact) {
    return (
      <section
        id="sponsors"
        className="py-16 md:py-20 relative overflow-x-clip text-[#F7F0E4]"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-8 text-center">
          <div className="flex flex-col items-center justify-center mb-8">
            <AmdavadLogo
              className="h-16 sm:h-20 w-auto object-contain mb-3 drop-shadow-[0_6px_18px_rgba(249,115,22,0.35)]"
              width={240}
              height={82}
            />
            <h2 className="font-normal font-wc-rough-trad text-[#F7F0E4] text-[clamp(2.6rem,5vw,4.5rem)] leading-none">
              {sponsorshipConfig.heading}
            </h2>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={SECTION_VIEWPORT}
            transition={sectionTransition()}
            className="rounded-2xl border-2 border-[#D4A853] bg-[#1F1B18] p-7 sm:p-10 text-center shadow-[0_14px_42px_-16px_rgba(249,115,22,0.32)] space-y-5"
          >
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#F97316]/15 text-[#FB923C] border border-[#F97316]/40 text-xs font-semibold uppercase tracking-widest">
              Official Partner Lineup Coming Soon
            </span>

            <p className="font-averta-std text-[#D9CBB6] text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              Confirmed partner logos will appear here as partnerships are
              announced. View all 8 sponsorship tiers and partnership packages
              on our sponsor page.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
              <Link href="/sponsor">
                <Button
                  variant="primary"
                  className="h-12 px-8 flex items-center justify-center border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853,inset_0_0_0_2px_#FB923C]"
                >
                  <span className="font-semibold text-white text-base">
                    Become a Partner
                  </span>
                </Button>
              </Link>
              <Link
                href="/brochure"
                className="text-xs sm:text-sm font-semibold text-[#E5BC66] hover:text-[#FB923C] underline underline-offset-4 transition-colors"
              >
                View Brochures →
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="sponsors"
      className="py-20 md:py-28 relative overflow-x-clip text-[#F7F0E4]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Heading with Amdavad Hacks Logo */}
        <div className="flex flex-col items-center justify-center mb-12 text-center">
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
                className="h-12 px-8 flex items-center justify-center border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853,inset_0_0_0_2px_#FB923C]"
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

        {/* Future Sponsor & Partner Tiers Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SPONSOR_TIERS.map((tier, idx) => (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={cardTransition(idx)}
              className="rounded-xl border border-[#D4A853]/35 bg-[#1B1815] p-6 flex flex-col justify-between hover:border-[#F97316] transition-colors"
            >
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#E5BC66] mb-2">
                  {tier.status}
                </span>
                <h3 className="font-averta-std font-bold text-[#F7F0E4] text-lg mb-2 leading-snug">
                  {tier.title}
                </h3>
                <p className="font-averta-std text-[#D9CBB6] text-sm leading-relaxed">
                  {tier.description}
                </p>
              </div>
              <Link
                href={`/sponsor?tier=${encodeURIComponent(tier.id)}`}
                className="mt-5 text-left text-xs font-semibold text-[#FB923C] hover:underline"
              >
                Enquire for {tier.title} →
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
