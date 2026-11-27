'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CalendarClock, Handshake, Sparkles, X } from 'lucide-react';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';
import Typography from '../Typography';

export function scrollToSection(sectionId: string) {
  const element = document.getElementById(sectionId);
  if (element) {
    const offsetPosition =
      element.getBoundingClientRect().top + window.pageYOffset - 80;
    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth',
    });
  }
}

const UNIFORM_BTN_CLASS =
  'w-[276px] h-14 px-4 flex flex-row items-center justify-center gap-2.5 whitespace-nowrap';

export default function HeroButtons() {
  const [showRegModal, setShowRegModal] = useState(false);

  return (
    <>
      <div className="relative z-40 flex flex-wrap justify-center items-center gap-4 mt-6 px-4">
        <Link href="/interest" className="inline-block">
          <Button variant="primary" className={UNIFORM_BTN_CLASS}>
            <Sparkles className="size-5 shrink-0 text-white" />
            <span className="text-white text-[15px] font-semibold">
              Show Your Interest
            </span>
          </Button>
        </Link>

        <Button
          variant="secondary"
          className={UNIFORM_BTN_CLASS}
          onClick={() => setShowRegModal(true)}
        >
          <CalendarClock className="size-5 shrink-0 text-[#F97316]" />
          <span className="text-[#171717] text-[15px] font-semibold">
            Registrations Opening Soon
          </span>
        </Button>

        <Link href="/sponsor" className="inline-block">
          <Button variant="secondary" className={UNIFORM_BTN_CLASS}>
            <Handshake className="size-5 shrink-0 text-[#F97316]" />
            <span className="text-[#171717] text-[15px] font-semibold">
              Become a Sponsor
            </span>
          </Button>
        </Link>
      </div>

      {showRegModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowRegModal(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-[#FFF9F0] border-2 border-[#D4A853] p-6 sm:p-8 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowRegModal(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 text-[#171717]/70 hover:text-[#F97316] transition-colors cursor-pointer"
            >
              <X className="size-5" />
            </button>

            <span className="inline-block px-3 py-1 rounded-full bg-[#FFEDD5] text-[#C2410C] text-xs font-semibold tracking-wider uppercase mb-3 border border-[#F97316]/30">
              Coming Soon
            </span>

            <Typography.H4 className="font-averta-std text-[#171717] font-bold mb-2">
              {EVENT_CONFIG.name} Registrations
            </Typography.H4>

            <p className="font-averta-std text-[#524a40] text-sm sm:text-base leading-relaxed mb-4">
              Registrations for our Hybrid Hackathon (Round 1: Online Qualifier
              &amp; Round 2: Onsite Grand Finale in {EVENT_CONFIG.location}) are
              opening soon.
            </p>

            <div className="rounded-xl bg-white border border-[#E8D5B5] p-4 space-y-2 text-sm text-[#171717] mb-5">
              <p>
                <span className="font-semibold">Dates &amp; Venue:</span>{' '}
                {EVENT_CONFIG.datesStatus}
              </p>
              <p>
                <span className="font-semibold">Registration Fee:</span>{' '}
                {EVENT_CONFIG.registrationFeeStatus}
              </p>
              <p>
                <span className="font-semibold">Enquiries:</span>{' '}
                <a
                  href={EVENT_CONFIG.contact.phoneHref}
                  className="text-[#F97316] font-semibold hover:underline"
                >
                  {EVENT_CONFIG.contact.primaryName} ({EVENT_CONFIG.contact.phone})
                </a>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/interest" className="flex-1">
                <Button
                  variant="primary"
                  className="w-full py-2.5 text-center justify-center flex"
                  onClick={() => setShowRegModal(false)}
                >
                  <span className="font-semibold text-white">
                    Show Your Interest
                  </span>
                </Button>
              </Link>
              <Button
                variant="secondary"
                className="flex-1 py-2.5 text-center justify-center flex"
                onClick={() => {
                  setShowRegModal(false);
                  scrollToSection('timeline');
                }}
              >
                <span className="font-semibold text-[#171717]">Timeline</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
