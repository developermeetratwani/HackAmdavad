'use client';

import React from 'react';
import { motion } from 'motion/react';
import Image from 'next/image';
import { PhoneCall, User } from 'lucide-react';
import { organizersData, teamConfig } from '@/config/team';
import Typography from '../Typography';

export default function OrganizingTeam() {
  return (
    <section
      id="team"
      className="py-24 px-4 sm:px-8 max-w-6xl mx-auto"
    >
      <div className="text-center mb-14">
        <Typography.H1 className="font-wc-rough-trad font-normal text-[#FFF9F0] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {teamConfig.heading}
        </Typography.H1>
        <p className="text-[#E8D5B5] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {teamConfig.subheading}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-7 max-w-6xl mx-auto">
        {organizersData.map((organizer, idx) => {
          const stampColor = organizer.stampColor || '#F97316';
          return (
            <motion.div
              key={organizer.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.1 }}
              className="group rounded-2xl border border-[#D4A853]/35 bg-[#1E1C1A] p-5 flex flex-col justify-between shadow-[0_14px_35px_-15px_rgba(0,0,0,0.65)] hover:border-[#D4A853] hover:-translate-y-1 transition-all duration-300"
            >
              {/* Perforated Postage-Stamp Frame */}
              <div
                className="relative px-4 pt-3.5 pb-3.5 mb-5"
                style={{ backgroundColor: stampColor }}
              >
                {/* Scalloped Stamp Perforations (4 edges matching #1E1C1A card bg) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 right-0 h-[10px]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 10px 0, #1E1C1A 5.5px, transparent 6px)',
                    backgroundSize: '20px 10px',
                    backgroundRepeat: 'repeat-x',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-0 right-0 h-[10px]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 10px 10px, #1E1C1A 5.5px, transparent 6px)',
                    backgroundSize: '20px 10px',
                    backgroundRepeat: 'repeat-x',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 left-0 w-[10px]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 0 10px, #1E1C1A 5.5px, transparent 6px)',
                    backgroundSize: '10px 20px',
                    backgroundRepeat: 'repeat-y',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 right-0 w-[10px]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 10px 10px, #1E1C1A 5.5px, transparent 6px)',
                    backgroundSize: '10px 20px',
                    backgroundRepeat: 'repeat-y',
                  }}
                />

                {/* Top Stamp Header with Punch Holes */}
                <div className="relative z-10 flex items-center justify-between px-1 mb-2.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#1E1C1A] inline-block shrink-0" />
                  <span className="font-mono text-[11px] sm:text-xs font-bold tracking-[0.22em] text-white uppercase">
                    {organizer.staffCode || `STAFF : 27-0${idx + 1}`}
                  </span>
                  <span className="w-3.5 h-3.5 rounded-full bg-[#1E1C1A] inline-block shrink-0" />
                </div>

                {/* Inner Portrait Container */}
                <div className="relative z-10 aspect-square w-full rounded-md overflow-hidden bg-[#F5F5F5] shadow-inner">
                  {organizer.image ? (
                    <>
                      <Image
                        src={organizer.image}
                        alt={organizer.name}
                        fill
                        sizes="(max-width: 768px) 90vw, 320px"
                        className="object-cover object-top grayscale contrast-110 group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      {/* Subtle Printed Halftone Texture Overlay */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-[0.08]"
                        style={{
                          backgroundImage:
                            'radial-gradient(#171717 1px, transparent 1px)',
                          backgroundSize: '4px 4px',
                        }}
                      />
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#524a40]">
                      <User className="size-12 mb-1" />
                      <span className="text-xs uppercase tracking-widest">
                        Photo Soon
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom Stamp Role Label */}
                <div className="relative z-10 text-center mt-2.5">
                  <span className="font-mono text-[11px] font-bold tracking-[0.2em] text-white uppercase">
                    {organizer.stampRole || organizer.role}
                  </span>
                </div>
              </div>

              {/* Card Footer Details */}
              <div className="px-1 flex flex-col items-start text-left">
                <h3 className="font-averta-std font-bold text-[#FFF9F0] text-xl sm:text-2xl mb-1">
                  {organizer.name}
                </h3>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A853] mb-3">
                  AMDAVAD HACKS • {organizer.role}
                </p>
                <p className="font-averta-std text-[#E8D5B5]/80 text-xs sm:text-sm leading-relaxed mb-4">
                  {organizer.bio}
                </p>

                {organizer.phone && (
                  <a
                    href={`tel:${organizer.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#171717] border border-[#D4A853]/50 text-[#FFF9F0] text-xs font-semibold hover:border-[#F97316] hover:text-[#F97316] transition-colors"
                  >
                    <PhoneCall className="size-3.5 text-[#F97316]" />
                    <span>{organizer.phone}</span>
                  </a>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
