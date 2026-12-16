'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, PhoneCall } from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { StyledName } from '@/components/ui/styled-name';
import { FOOTER_INFO, navItems, SOCIALS } from '@/config/marginals';

export default function Footer() {
  const pathname = usePathname();
  const showSkyline = pathname !== '/sponsor';

  return (
    <footer
      id="footer"
      className="relative w-full bg-[#FFF9F0] border-t-2 border-[#D4A853]/70 pt-12 pb-8 mt-10 overflow-hidden"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">
        <h2 className="sr-only">Site Navigation and Organizer Contact</h2>
        {/* Main Footer Columns + Stretched Subtle Skyline Horizon Behind Lower Content */}
        <div className="relative border-b border-[#E8D5B5] pb-12">
          {showSkyline && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 overflow-hidden flex items-end">
              <Image
                src="/ahmedabad-skyline.webp"
                alt="Ahmedabad Heritage Skyline featuring Patang Hotel, Atal Bridge, and Twin Minarets"
                width={1600}
                height={520}
                className="w-full h-36 sm:h-48 md:h-60 object-fill object-bottom opacity-30 block"
                loading="eager"
              />
            </div>
          )}

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-10">
            {/* Brand Column */}
            <div className="flex flex-col items-start">
              <AmdavadLogo
                className="h-14 w-auto object-contain mb-3"
                width={200}
                height={68}
              />
              <h3 className="font-averta-std font-bold text-[#171717] text-lg mb-1">
                {FOOTER_INFO.brandName}
              </h3>
              <p className="font-averta-std text-sm text-[#F97316] font-semibold mb-1">
                {FOOTER_INFO.tagline}
              </p>
              <p className="font-averta-std text-xs uppercase tracking-widest text-[#D4A853] font-bold mb-3">
                {FOOTER_INFO.secondaryTagline}
              </p>
              <div className="inline-flex items-center gap-1.5 text-sm text-[#524a40]">
                <MapPin className="size-4 text-[#F97316]" />
                <span>{FOOTER_INFO.location}</span>
              </div>
            </div>

            {/* Quick Navigation */}
            <div>
              <h3 className="font-averta-std font-bold text-[#171717] uppercase tracking-wider text-xs mb-4">
                Quick Navigation
              </h3>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-4">
                {navItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="text-sm font-medium text-[#524a40] hover:text-[#F97316] transition-colors"
                  >
                    {item.name}
                  </Link>
                ))}
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-[#524a40] hover:text-[#F97316] transition-colors"
                >
                  Team Dashboard
                </Link>
                <Link
                  href="/interest"
                  className="text-sm font-medium text-[#524a40] hover:text-[#F97316] transition-colors"
                >
                  Show Interest
                </Link>
                <Link
                  href="/sponsor"
                  className="text-sm font-medium text-[#524a40] hover:text-[#F97316] transition-colors"
                >
                  Become a Sponsor
                </Link>
                <Link
                  href="/brochure"
                  className="text-sm font-medium text-[#524a40] hover:text-[#F97316] transition-colors"
                >
                  Brochures
                </Link>
              </div>
            </div>

            {/* Sponsorship Enquiries & Socials */}
            <div>
              <h3 className="font-averta-std font-bold text-[#171717] uppercase tracking-wider text-xs mb-4">
                Sponsorship &amp; General Enquiries
              </h3>
              <div className="rounded-xl bg-white/75 border border-[#D4A853]/60 p-4 mb-5 space-y-2">
                <p className="text-xs text-[#524a40] mb-1">
                  Organizer Contacts
                </p>
                <a
                  href={FOOTER_INFO.contactHref}
                  className="flex items-center gap-2 font-bold text-[#171717] hover:text-[#F97316] transition-colors text-sm"
                >
                  <PhoneCall className="size-4 text-[#F97316]" />
                  <span>
                    <StyledName name={FOOTER_INFO.contactName} /> —{' '}
                    {FOOTER_INFO.contactPhone}
                  </span>
                </a>
                {FOOTER_INFO.secondaryContactPhone && (
                  <a
                    href={FOOTER_INFO.secondaryContactHref}
                    className="flex items-center gap-2 font-bold text-[#171717] hover:text-[#F97316] transition-colors text-sm"
                  >
                    <PhoneCall className="size-4 text-[#F97316]" />
                    <span>
                      <StyledName name={FOOTER_INFO.secondaryContactName} /> —{' '}
                      {FOOTER_INFO.secondaryContactPhone}
                    </span>
                  </a>
                )}
              </div>

              <h3 className="font-averta-std font-bold text-[#171717] uppercase tracking-wider text-xs mb-2.5">
                Official Socials
              </h3>
              <div className="flex flex-wrap gap-2">
                {SOCIALS.map((social) =>
                  social.href ? (
                    <Link
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-full bg-white border border-[#D4A853] text-xs font-semibold text-[#171717] hover:border-[#F97316] hover:text-[#F97316] transition-colors"
                    >
                      {social.name}
                    </Link>
                  ) : (
                    <span
                      key={social.name}
                      title={`${social.name} — ${social.status}`}
                      className="px-3 py-1 rounded-full bg-[#FFEDD5]/80 border border-[#D4A853]/50 text-xs font-medium text-[#524a40]"
                    >
                      {social.name}: {social.status}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        <GujaratiPattern className="w-full h-5 my-4 opacity-75" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#524a40]">
          <p>{FOOTER_INFO.copyright}</p>
          <p>{FOOTER_INFO.attribution}</p>
        </div>
      </div>
    </footer>
  );
}
