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
      className="py-24 px-4 sm:px-8 max-w-5xl mx-auto"
    >
      <div className="text-center mb-14">
        <Typography.H1 className="font-wc-rough-trad font-normal text-[#FFF9F0] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {teamConfig.heading}
        </Typography.H1>
        <p className="text-[#E8D5B5] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {teamConfig.subheading}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {organizersData.map((organizer, idx) => (
          <motion.div
            key={organizer.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.12 }}
            className="rounded-2xl border-2 border-[#D4A853]/75 bg-[#24211E] p-7 flex flex-col items-center text-center shadow-lg hover:border-[#F97316] transition-colors"
          >
            {/* Heritage Gold Portrait Frame */}
            <div className="relative w-32 h-32 rounded-full border-2 border-[#D4A853] p-1 mb-5 bg-[#171717] flex items-center justify-center overflow-hidden">
              {organizer.image ? (
                <Image
                  src={organizer.image}
                  alt={organizer.name}
                  fill
                  className="object-cover rounded-full"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-gradient-to-br from-[#F97316]/25 to-[#D4A853]/25 flex flex-col items-center justify-center text-[#D4A853]">
                  <User className="size-10 mb-1" />
                  <span className="text-[10px] uppercase tracking-widest opacity-80">
                    Photo Soon
                  </span>
                </div>
              )}
            </div>

            <h3 className="font-averta-std font-bold text-[#FFF9F0] text-2xl mb-1">
              {organizer.name}
            </h3>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-[#F97316] mb-3">
              {organizer.role}
            </p>
            <p className="font-averta-std text-[#E8D5B5]/85 text-sm leading-relaxed mb-4">
              {organizer.bio}
            </p>

            {organizer.phone && (
              <a
                href={`tel:${organizer.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#171717] border border-[#D4A853]/60 text-[#FFF9F0] text-xs font-semibold hover:border-[#F97316] hover:text-[#F97316] transition-colors"
              >
                <PhoneCall className="size-3.5 text-[#F97316]" />
                <span>{organizer.phone}</span>
              </a>
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
}
