'use client';

import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Globe, MapPin } from 'lucide-react';
import { formatConfig } from '@/config/format';

export default function HackathonFormat() {
  return (
    <section
      id="format"
      className="py-20 md:py-28 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-14">
        <h2 className="font-wc-rough-trad font-normal text-[#F97316] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {formatConfig.heading}
        </h2>
        <p className="text-[#524a40] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {formatConfig.subheading}
        </p>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-stretch">
        {/* Center Connecting Bridge Arrow on Desktop */}
        <div
          aria-hidden="true"
          className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-[#F97316] border-4 border-[#FFF9F0] text-white items-center justify-center shadow-[0_10px_28px_-6px_rgba(249,115,22,0.75)]"
        >
          <ArrowRight className="size-5" />
        </div>

        {formatConfig.rounds.map((round, index) => {
          const isFinale = round.roundNumber === 2;

          return (
            <motion.div
              key={round.roundNumber}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: index * 0.12 }}
              className={`relative flex flex-col justify-between rounded-3xl border-2 p-7 sm:p-9 transition-all duration-300 hover:-translate-y-1.5 overflow-hidden ${
                isFinale
                  ? 'border-[#D4A853] bg-gradient-to-br from-[#171717] via-[#24211E] to-[#171717] text-[#FFF9F0] shadow-[0_18px_45px_-16px_rgba(249,115,22,0.4)] hover:border-[#F97316]'
                  : 'border-[#D4A853] bg-gradient-to-b from-white via-[#FFFDF9] to-[#FFF9F0] text-[#171717] shadow-[0_12px_34px_-14px_rgba(249,115,22,0.22)] hover:border-[#F97316] hover:shadow-[0_16px_38px_-12px_rgba(249,115,22,0.35)]'
              }`}
            >
              {/* Subtle Oversized Watermark Number */}
              <span
                aria-hidden="true"
                className={`pointer-events-none select-none font-sketch-block text-[7rem] leading-none absolute top-3 right-5 ${
                  isFinale ? 'text-[#D4A853]/12' : 'text-[#F97316]/8'
                }`}
              >
                0{round.roundNumber}
              </span>

              <div className="relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <span
                    className={`font-sketch-block text-5xl leading-none ${
                      isFinale ? 'text-[#FB923C]' : 'text-[#F97316]'
                    }`}
                  >
                    0{round.roundNumber}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border ${
                      isFinale
                        ? 'bg-[#F97316]/20 text-[#FB923C] border-[#D4A853]/55'
                        : 'bg-[#FFEDD5] text-[#C2410C] border-[#F97316]/35'
                    }`}
                  >
                    {round.roundNumber === 1 ? (
                      <Globe className="size-3.5" />
                    ) : (
                      <MapPin className="size-3.5" />
                    )}
                    {round.mode}
                  </span>
                </div>

                <h3
                  className={`font-averta-std font-extrabold text-xl sm:text-2xl leading-snug mb-2 ${
                    isFinale ? 'text-[#FFF9F0]' : 'text-[#171717]'
                  }`}
                >
                  Round {round.roundNumber} — {round.title}
                </h3>

                <p className="text-xs font-bold uppercase tracking-wider text-[#D4A853] mb-4">
                  {round.location} • Dates: {round.dateStatus}
                </p>

                <p
                  className={`font-averta-std text-sm sm:text-base leading-relaxed mb-6 ${
                    isFinale ? 'text-[#E8D5B5]' : 'text-[#524a40]'
                  }`}
                >
                  {round.description}
                </p>
              </div>

              <ul
                className={`relative z-10 space-y-2.5 pt-5 border-t ${
                  isFinale ? 'border-[#D4A853]/30' : 'border-[#E8D5B5]'
                }`}
              >
                {round.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className={`flex items-start gap-2.5 text-sm font-medium ${
                      isFinale ? 'text-[#FFF9F0]' : 'text-[#171717]'
                    }`}
                  >
                    <CheckCircle2 className="size-4 text-[#F97316] shrink-0 mt-0.5" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
