'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';
import { openCookiePreferences } from '@/components/ui/cookie-consent';
import { StyledName } from '@/components/ui/styled-name';
import { FOOTER_INFO, navItems, SOCIALS } from '@/config/marginals';

export default function Footer() {
  const pathname = usePathname();
  const showSkyline = pathname !== '/sponsor';

  return (
    <footer
      id="footer"
      className="relative w-full bg-surface-page border-t-2 border-border-gold/70 pt-12 pb-8 overflow-hidden"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">
        <h2 className="sr-only">Site Navigation and Organizer Contact</h2>

        {/* Main Footer Columns + Subtle Skyline Horizon Behind Lower Content */}
        <div className="relative border-b border-border-subtle pb-12">
          {showSkyline && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 overflow-hidden flex items-end">
              <Image
                src="/ahmedabad-skyline.webp"
                alt=""
                aria-hidden="true"
                width={1600}
                height={520}
                className="w-full h-24 sm:h-36 md:h-44 object-cover object-bottom opacity-[0.08] sm:opacity-[0.11] dark:invert dark:opacity-[0.08] dark:sepia block"
                loading="lazy"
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
              <h3 className="font-averta-std font-bold text-ink-primary text-lg mb-1">
                {FOOTER_INFO.brandName}
              </h3>
              <p className="font-averta-std text-sm text-ink-brand font-semibold mb-1">
                {FOOTER_INFO.tagline}
              </p>
              <p className="font-averta-std text-xs uppercase tracking-widest text-ink-gold font-bold mb-3">
                {FOOTER_INFO.secondaryTagline}
              </p>
              <div className="text-sm text-ink-secondary">
                <span>{FOOTER_INFO.location}</span>
              </div>
            </div>

            {/* Quick Navigation */}
            <div>
              <h3 className="font-averta-std font-bold text-ink-primary uppercase tracking-wider text-xs mb-4">
                Quick Navigation
              </h3>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-4">
                {navItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="text-sm font-medium text-ink-secondary hover:text-ink-accent transition-colors"
                  >
                    {item.name}
                  </Link>
                ))}
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-ink-secondary hover:text-ink-accent transition-colors"
                >
                  Team Dashboard
                </Link>
                <Link
                  href="/interest"
                  className="text-sm font-medium text-ink-secondary hover:text-ink-accent transition-colors"
                >
                  Show Interest
                </Link>
                <Link
                  href="/sponsor"
                  className="text-sm font-medium text-ink-secondary hover:text-ink-accent transition-colors"
                >
                  Become a Sponsor
                </Link>
                <Link
                  href="/brochure"
                  className="text-sm font-medium text-ink-secondary hover:text-ink-accent transition-colors"
                >
                  Brochures
                </Link>
              </div>
            </div>

            {/* Sponsorship Enquiries & Socials */}
            <div>
              <h3 className="font-averta-std font-bold text-ink-primary uppercase tracking-wider text-xs mb-4">
                Sponsorship &amp; General Enquiries
              </h3>
              <div className="rounded-xl bg-surface-card/96 border border-border-gold/60 p-4 mb-5 space-y-3">
                <p className="text-xs font-semibold text-ink-muted mb-1">
                  Organizer Contacts
                </p>
                <div className="space-y-0.5">
                  <a
                    href={FOOTER_INFO.contactHref}
                    className="flex items-start font-bold text-ink-primary hover:text-ink-accent transition-colors text-sm"
                  >
                    <span className="flex flex-wrap items-baseline gap-x-1.5">
                      <span>
                        <StyledName name={FOOTER_INFO.contactName} />
                      </span>
                      <span className="whitespace-nowrap">
                        {FOOTER_INFO.contactPhone}
                      </span>
                    </span>
                  </a>
                  {FOOTER_INFO.contactEmail && (
                    <a
                      href={`mailto:${FOOTER_INFO.contactEmail}`}
                      className="block text-xs font-medium text-ink-secondary hover:text-ink-accent transition-colors break-all"
                    >
                      {FOOTER_INFO.contactEmail}
                    </a>
                  )}
                </div>
                {FOOTER_INFO.secondaryContactPhone && (
                  <div className="space-y-0.5">
                    <a
                      href={FOOTER_INFO.secondaryContactHref}
                      className="flex items-start font-bold text-ink-primary hover:text-ink-accent transition-colors text-sm"
                    >
                      <span className="flex flex-wrap items-baseline gap-x-1.5">
                        <span>
                          <StyledName name={FOOTER_INFO.secondaryContactName} />
                        </span>
                        <span className="whitespace-nowrap">
                          {FOOTER_INFO.secondaryContactPhone}
                        </span>
                      </span>
                    </a>
                    {FOOTER_INFO.secondaryContactEmail && (
                      <a
                        href={`mailto:${FOOTER_INFO.secondaryContactEmail}`}
                        className="block text-xs font-medium text-ink-secondary hover:text-ink-accent transition-colors break-all"
                      >
                        {FOOTER_INFO.secondaryContactEmail}
                      </a>
                    )}
                  </div>
                )}
                {FOOTER_INFO.tertiaryContactPhone && (
                  <div className="space-y-0.5">
                    <a
                      href={FOOTER_INFO.tertiaryContactHref}
                      className="flex items-start font-bold text-ink-primary hover:text-ink-accent transition-colors text-sm"
                    >
                      <span className="flex flex-wrap items-baseline gap-x-1.5">
                        <span>
                          <StyledName name={FOOTER_INFO.tertiaryContactName} />
                        </span>
                        <span className="whitespace-nowrap">
                          {FOOTER_INFO.tertiaryContactPhone}
                        </span>
                      </span>
                    </a>
                    {FOOTER_INFO.tertiaryContactEmail && (
                      <a
                        href={`mailto:${FOOTER_INFO.tertiaryContactEmail}`}
                        className="block text-xs font-medium text-ink-secondary hover:text-ink-accent transition-colors break-all"
                      >
                        {FOOTER_INFO.tertiaryContactEmail}
                      </a>
                    )}
                  </div>
                )}
              </div>

              <h3 className="font-averta-std font-bold text-ink-primary uppercase tracking-wider text-xs mb-2.5">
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
                      className="px-3 py-1 rounded-full bg-surface-card border border-border-gold text-xs font-semibold text-ink-primary hover:border-[#F97316] hover:text-ink-accent transition-colors"
                    >
                      {social.name}
                    </Link>
                  ) : (
                    <span
                      key={social.name}
                      title={`${social.name} — ${social.status}`}
                      className="px-3 py-1 rounded-full bg-surface-tint border border-border-gold/50 text-xs font-medium text-ink-secondary"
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

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted text-center sm:text-left">
          <p>{FOOTER_INFO.copyright}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-semibold">
            <Link
              href="/privacy"
              className="hover:text-ink-accent transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="hover:text-ink-accent transition-colors"
            >
              Terms
            </Link>
            <Link
              href="/refund-policy"
              className="hover:text-ink-accent transition-colors"
            >
              Refund Policy
            </Link>
            <Link
              href="/code-of-conduct"
              className="hover:text-ink-accent transition-colors"
            >
              Code of Conduct
            </Link>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="hover:text-ink-accent transition-colors cursor-pointer"
            >
              Cookie Preferences
            </button>
          </div>
          <p>{FOOTER_INFO.attribution}</p>
        </div>
      </div>
    </footer>
  );
}
