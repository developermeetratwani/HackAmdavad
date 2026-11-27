'use client';

import React from 'react';
import { motion } from 'motion/react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { TextReveal } from '@/components/ui/text-reveal';
import { aboutConfig } from '@/config/about';
import Typography from '../Typography';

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

          <Typography.H1 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.4rem,4.8vw,4.3rem)] leading-tight mb-3">
            {aboutConfig.title}
          </Typography.H1>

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
              className="rounded-xl border-2 border-[#E8D5B5] bg-white p-5 text-center shadow-sm hover:border-[#F97316] transition-colors"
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
      </div>
    </section>
  );
};

export default About;
