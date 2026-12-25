'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { cardTransition, SECTION_VIEWPORT } from '@/lib/motion';
import { tracksConfig } from '@/config/tracks';

export default function Tracks() {
  return (
    <section id="tracks" className="py-24 px-4 sm:px-8 text-[#F7F0E4]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-wc-rough-trad font-normal text-[#F7F0E4] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
            {tracksConfig.heading}
          </h2>
          <p className="text-[#E8D5B5] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
            {tracksConfig.subheading}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tracksConfig.tracks.map((track, idx) => (
            <motion.div
              key={track.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={cardTransition(idx)}
              className="group relative h-full rounded-2xl border border-[#D4A853]/40 bg-[#1F1B18] p-6 flex flex-col justify-between transition-all duration-300 hover:border-[#F97316] hover:-translate-y-1 hover:shadow-[0_14px_32px_-12px_rgba(249,115,22,0.38)] overflow-hidden"
            >
              <div>
                <span className="block font-sketch-block text-3xl leading-none text-[#FB923C] mb-3">
                  0{idx + 1}
                </span>

                <h3 className="font-averta-std font-bold text-[#F7F0E4] text-lg sm:text-xl leading-snug mb-1">
                  {track.title}
                </h3>
                <p className="text-xs font-bold uppercase tracking-wider text-[#E5BC66] mb-3">
                  {track.subtitle}
                </p>
                <p className="font-averta-std text-[#D9CBB6] text-sm leading-relaxed">
                  {track.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-[#D4A853]/25 flex items-center justify-between text-xs text-[#E5BC66] font-medium">
                <span>Track 0{idx + 1}</span>
                <Link
                  href={`/register?track=${encodeURIComponent(track.id)}`}
                  className="font-bold text-[#FB923C] hover:text-[#F97316] hover:underline"
                >
                  Build in Track →
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
