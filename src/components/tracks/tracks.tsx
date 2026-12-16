'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  Brain,
  Building2,
  GraduationCap,
  HeartPulse,
  Landmark,
  Leaf,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { tracksConfig } from '@/config/tracks';
import { InnovationTrack } from '@/types/event';

const iconMap: Record<InnovationTrack['iconName'], React.ReactNode> = {
  brain: <Brain className="size-6" />,
  landmark: <Landmark className="size-6" />,
  'graduation-cap': <GraduationCap className="size-6" />,
  'heart-pulse': <HeartPulse className="size-6" />,
  leaf: <Leaf className="size-6" />,
  'building-2': <Building2 className="size-6" />,
  'shield-check': <ShieldCheck className="size-6" />,
  sparkles: <Sparkles className="size-6" />,
};

export default function Tracks() {
  return (
    <section id="tracks" className="py-24 px-4 sm:px-8 text-[#FFF9F0]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-wc-rough-trad font-normal text-[#FFF9F0] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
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
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="group relative rounded-2xl border border-[#D4A853]/45 bg-[#24211E]/95 p-6 flex flex-col justify-between transition-all duration-300 hover:border-[#F97316] hover:-translate-y-1 hover:shadow-[0_12px_30px_-10px_rgba(249,115,22,0.35)] overflow-hidden"
            >
              <div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 border border-[#D4A853]/50 bg-[#171717] text-[#F97316] group-hover:bg-[#F97316] group-hover:text-white transition-colors">
                  {iconMap[track.iconName]}
                </div>

                <h3 className="font-averta-std font-bold text-[#FFF9F0] text-lg sm:text-xl leading-snug mb-1">
                  {track.title}
                </h3>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D4A853] mb-3">
                  {track.subtitle}
                </p>
                <p className="font-averta-std text-[#E8D5B5]/85 text-sm leading-relaxed">
                  {track.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-[#D4A853]/25 flex items-center justify-between text-xs text-[#D4A853] font-medium">
                <span>Track 0{idx + 1}</span>
                <Link
                  href={`/register?track=${encodeURIComponent(track.id)}`}
                  className="font-bold text-[#F97316] hover:underline"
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
