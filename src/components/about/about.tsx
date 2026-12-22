'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { TextReveal } from '@/components/ui/text-reveal';
import { aboutConfig } from '@/config/about';
import { EVENT_CONFIG } from '@/config/event';
import { tracksConfig } from '@/config/tracks';

const About: React.FC = () => {
  return (
    <section
      className="relative py-20 md:py-28 px-4 sm:px-8 bg-[#FFF9F0]"
      id="about"
    >
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center text-center mb-10"
        >
          <AmdavadLogo
            className="h-20 sm:h-24 w-auto object-contain mb-4 drop-shadow-[0_6px_16px_rgba(249,115,22,0.25)]"
            width={280}
            height={96}
          />

          <h2 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.4rem,4.8vw,4.3rem)] leading-tight mb-3">
            {aboutConfig.title}
          </h2>

          {/* Blinking Orange Heritage Mark */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#FFEDD5] border border-[#F97316]/45">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F97316] opacity-80" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F97316]" />
            </span>
            <p className="font-averta-std text-xs sm:text-sm uppercase tracking-[0.22em] text-[#C2410C] font-bold mb-0">
              {aboutConfig.secondaryTagline}
            </p>
          </div>
        </motion.div>

        <div className="w-full flex flex-col items-center justify-center rounded-2xl border-2 border-[#D4A853]/80 bg-white p-6 sm:p-10 shadow-[0_10px_30px_-15px_rgba(249,115,22,0.25)] mb-10">
          <TextReveal>{aboutConfig.description}</TextReveal>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {aboutConfig.highlights.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="rounded-xl border-2 border-[#E8D5B5] bg-white p-5 text-center shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#F97316] hover:shadow-[0_14px_34px_-8px_rgba(249,115,22,0.45)] cursor-default"
            >
              <p className="text-xs font-bold uppercase tracking-widest text-[#D4A853] mb-1.5">
                {item.label}
              </p>
              <p className="font-averta-std font-bold text-[#171717] text-sm sm:text-base">
                {item.value}
              </p>
            </motion.div>
          ))}
        </div>

        {/* AEO & GEO Quick-Reference Event Summary */}
        <div className="mt-8 rounded-2xl border-2 border-[#E8D5B5] bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5 pb-4 border-b border-[#E8D5B5]">
            <div>
              <h3 className="font-averta-std font-bold text-[#171717] text-lg sm:text-xl">
                {EVENT_CONFIG.name} at a Glance
              </h3>
              <p className="font-averta-std text-xs sm:text-sm text-[#524a40]">
                Key details for student innovators, partners, and organizers
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs sm:text-sm font-semibold">
              <Link
                href="/register"
                className="text-[#C2410C] hover:text-[#F97316] underline underline-offset-4"
              >
                Register Now (₹99)
              </Link>
              <Link
                href="/join"
                className="text-[#C2410C] hover:text-[#F97316] underline underline-offset-4"
              >
                Join Team
              </Link>
              <Link
                href="/sponsor"
                className="text-[#C2410C] hover:text-[#F97316] underline underline-offset-4"
              >
                Partner With Us
              </Link>
              <Link
                href="/brochure"
                className="text-[#C2410C] hover:text-[#F97316] underline underline-offset-4"
              >
                Event Brochures
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div>
              <dt className="font-bold text-[#171717]">
                What is Amdavad Hacks 2027?
              </dt>
              <dd className="text-[#524a40] mt-0.5 leading-relaxed">
                An independent, student-led {EVENT_CONFIG.format.toLowerCase()}{' '}
                in {EVENT_CONFIG.location} combining an Online Qualifier with an
                Onsite Grand Finale.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-[#171717]">Innovation Tracks</dt>
              <dd className="text-[#524a40] mt-0.5 leading-relaxed">
                {tracksConfig.tracks.length} proposed domains:{' '}
                {tracksConfig.tracks.map((track) => track.title).join(', ')}.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-[#171717]">Prizes &amp; Perks</dt>
              <dd className="text-[#524a40] mt-0.5 leading-relaxed">
                {EVENT_CONFIG.prizePoolHeadline} — curated gifts, tech products,
                merchandise, software credits, and verified certificates.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-[#171717]">
                Tickets &amp; Team Size
              </dt>
              <dd className="text-[#524a40] mt-0.5 leading-relaxed">
                {EVENT_CONFIG.registrationFeeStatus}. Venue:{' '}
                {EVENT_CONFIG.venueStatus} ({EVENT_CONFIG.datesStatus}).
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
};

export default About;
