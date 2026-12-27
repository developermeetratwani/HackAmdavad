'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  cardTransition,
  SECTION_VIEWPORT,
  sectionTransition,
} from '@/lib/motion';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { HighlightPrizeText } from '@/components/ui/highlight-prize';
import { TextReveal } from '@/components/ui/text-reveal';
import { aboutConfig } from '@/config/about';

const About: React.FC = () => {
  return (
    <section
      className="relative pt-14 md:pt-16 pb-10 md:pb-12 px-4 sm:px-8"
      id="about"
    >
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={SECTION_VIEWPORT}
          transition={sectionTransition()}
          className="flex flex-col items-center text-center mb-8"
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
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-surface-tint border border-[#F97316]/45">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F97316] opacity-80" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F97316]" />
            </span>
            <p className="font-averta-std text-xs sm:text-sm uppercase tracking-[0.22em] text-ink-accent font-bold mb-0">
              {aboutConfig.secondaryTagline}
            </p>
          </div>
        </motion.div>

        {/* Merged About + At a Glance Card */}
        <div className="w-full rounded-2xl border-2 border-border-gold/80 bg-surface-card p-6 sm:p-9 shadow-[0_10px_30px_-15px_rgba(249,115,22,0.22)] dark:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] space-y-6">
          <TextReveal>{aboutConfig.description}</TextReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {aboutConfig.highlights.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={SECTION_VIEWPORT}
                transition={cardTransition(idx)}
                className="rounded-xl border-2 border-border-subtle bg-surface-card p-5 text-center shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#F97316] hover:shadow-[0_14px_34px_-8px_rgba(249,115,22,0.38)] cursor-default"
              >
                <p className="text-xs font-bold uppercase tracking-widest text-ink-gold mb-1.5">
                  {item.label}
                </p>
                <p className="font-averta-std font-bold text-ink-primary text-sm sm:text-base">
                  <HighlightPrizeText text={item.value} />
                </p>
              </motion.div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-border-subtle">
            <Link
              href="/register"
              className="inline-flex items-center justify-center px-4 py-2 rounded bg-[#F97316] text-white border-2 border-[#171717] shadow-[0px_4px_0px_0px_#171717,inset_0_0_0_2px_#FB923C] text-xs sm:text-sm font-bold hover:brightness-105 active:translate-y-0.5 transition-transform duration-150"
            >
              Register Now (₹99)
            </Link>
            <Link
              href="/join"
              className="inline-flex items-center justify-center px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
            >
              Join Team
            </Link>
            <Link
              href="/sponsor"
              className="inline-flex items-center justify-center px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
            >
              Partner With Us
            </Link>
            <Link
              href="/volunteer"
              className="inline-flex items-center justify-center px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
            >
              Volunteer Crew
            </Link>
            <Link
              href="/brochure"
              className="inline-flex items-center justify-center px-4 py-2 rounded bg-[#FFF9F0] text-[#171717] border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] active:translate-y-0.5 transition-transform duration-150"
            >
              Event Brochures
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
