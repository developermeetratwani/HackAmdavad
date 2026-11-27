'use client';

import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Globe, MapPin } from 'lucide-react';
import { formatConfig } from '@/config/format';
import Typography from '../Typography';

export default function HackathonFormat() {
  return (
    <section
      id="format"
      className="py-20 md:py-28 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-14">
        <Typography.H1 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {formatConfig.heading}
        </Typography.H1>
        <p className="text-[#524a40] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {formatConfig.subheading}
        </p>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        {formatConfig.rounds.map((round, index) => (
          <motion.div
            key={round.roundNumber}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: index * 0.12 }}
            className="relative flex flex-col justify-between rounded-2xl border-2 border-[#D4A853] bg-white p-7 sm:p-8 shadow-[0_8px_30px_-12px_rgba(249,115,22,0.22)] hover:border-[#F97316] transition-colors overflow-hidden"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <span className="font-sketch-block text-5xl text-[#F97316] leading-none">
                  0{round.roundNumber}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFEDD5] text-[#C2410C] text-xs font-bold uppercase tracking-wider border border-[#F97316]/35">
                  {round.roundNumber === 1 ? (
                    <Globe className="size-3.5" />
                  ) : (
                    <MapPin className="size-3.5" />
                  )}
                  {round.mode}
                </span>
              </div>

              <h3 className="font-averta-std font-bold text-[#171717] text-xl sm:text-2xl leading-snug mb-2">
                Round {round.roundNumber} — {round.title}
              </h3>

              <p className="text-xs font-bold uppercase tracking-wider text-[#D4A853] mb-4">
                {round.location} • Dates: {round.dateStatus}
              </p>

              <p className="font-averta-std text-[#524a40] text-sm sm:text-base leading-relaxed mb-6">
                {round.description}
              </p>
            </div>

            <ul className="space-y-2.5 pt-4 border-t border-[#E8D5B5]">
              {round.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-start gap-2.5 text-sm text-[#171717] font-medium"
                >
                  <CheckCircle2 className="size-4 text-[#F97316] shrink-0 mt-0.5" />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
