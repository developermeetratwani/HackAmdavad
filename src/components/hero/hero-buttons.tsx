'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import {
  Handshake,
  LayoutDashboard,
  Ticket,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';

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
  const modalRef = useRef<HTMLDialogElement | null>(null);

  return (
    <>
      <div className="relative z-40 flex flex-wrap justify-center items-center gap-4 mt-6 px-4">
        <Link href="/register" className="inline-block">
          <Button variant="primary" className={UNIFORM_BTN_CLASS}>
            <Ticket className="size-5 shrink-0 text-white" />
            <span className="text-white text-[15px] font-semibold">
              Register Now (₹150)
            </span>
          </Button>
        </Link>

        <Button
          variant="secondary"
          className={UNIFORM_BTN_CLASS}
          onClick={() => modalRef.current?.showModal()}
        >
          <Users className="size-5 shrink-0 text-[#F97316]" />
          <span className="text-[#171717] text-[15px] font-semibold">
            Join Team / Dashboard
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

      <dialog
        ref={modalRef}
        aria-labelledby="hero-team-modal-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === modalRef.current) {
            modalRef.current?.close();
          }
        }}
        className="m-auto w-full max-w-md rounded-2xl bg-[#FFF9F0] border-2 border-[#D4A853] p-6 sm:p-8 shadow-2xl text-left"
      >
        <form method="dialog">
          <button
            value="close"
            aria-label="Close modal"
            className="absolute top-4 right-4 text-[#171717]/70 hover:text-[#F97316] transition-colors cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </form>

        <span className="inline-block px-3 py-1 rounded-full bg-[#FFEDD5] text-[#C2410C] text-xs font-semibold tracking-wider uppercase mb-3 border border-[#F97316]/30">
          Registrations Open
        </span>

        <h1
          id="hero-team-modal-title"
          className="font-averta-std text-2xl sm:text-3xl text-[#171717] font-bold leading-tight mb-2"
        >
          {EVENT_CONFIG.name} Portal
        </h1>

        <p className="font-averta-std text-[#524a40] text-sm sm:text-base leading-relaxed mb-4">
          Solo participation &amp; teams of up to 4 builders allowed. Register
          via PhonePe and invite teammates instantly via WhatsApp or link.
        </p>

        <div className="rounded-xl bg-white border border-[#E8D5B5] p-4 space-y-2 text-sm text-[#171717] mb-5">
          <p>
            <span className="font-semibold">Ticket Fee:</span>{' '}
            {EVENT_CONFIG.registrationFeeStatus}
          </p>
          <p>
            <span className="font-semibold">Dates &amp; Venue:</span>{' '}
            {EVENT_CONFIG.datesStatus} ({EVENT_CONFIG.location})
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

        <div className="space-y-2.5">
          <Link
            href="/join"
            className="block"
            onClick={() => modalRef.current?.close()}
          >
            <Button
              variant="primary"
              className="w-full py-2.5 flex items-center justify-center gap-2"
            >
              <UserPlus className="size-4 text-white" />
              <span className="font-semibold text-white">
                Join Team via Invite Code
              </span>
            </Button>
          </Link>

          <div className="grid grid-cols-2 gap-2.5">
            <Link href="/dashboard" onClick={() => modalRef.current?.close()}>
              <Button
                variant="secondary"
                className="w-full py-2.5 px-3 flex items-center justify-center gap-1.5 text-sm"
              >
                <LayoutDashboard className="size-4 text-[#F97316]" />
                <span className="font-semibold text-[#171717]">Dashboard</span>
              </Button>
            </Link>
            <Link href="/interest" onClick={() => modalRef.current?.close()}>
              <Button
                variant="secondary"
                className="w-full py-2.5 px-3 flex items-center justify-center gap-1.5 text-sm"
              >
                <span className="font-semibold text-[#171717]">
                  Early Interest
                </span>
              </Button>
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
