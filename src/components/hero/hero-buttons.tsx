'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import {
  Handshake,
  LayoutDashboard,
  Megaphone,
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
      element.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({
      top: Math.max(0, offsetPosition),
      behavior: 'smooth',
    });
  }
}

const UNIFORM_BTN_CLASS =
  'w-full h-13 px-4 flex flex-row items-center justify-center gap-2 whitespace-nowrap';

export default function HeroButtons() {
  const modalRef = useRef<HTMLDialogElement | null>(null);

  return (
    <>
      <div className="relative z-30 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 mt-7 w-full max-w-5xl px-2 sm:px-4">
        <Link href="/register" className="w-full">
          <Button variant="primary" className={UNIFORM_BTN_CLASS}>
            <Ticket
              className="size-4.5 shrink-0 text-white"
              aria-hidden="true"
            />
            <span className="text-white text-[14px] xl:text-[15px] font-bold">
              Register Now (₹99)
            </span>
          </Button>
        </Link>

        <Button
          variant="secondary"
          className={UNIFORM_BTN_CLASS}
          onClick={() => modalRef.current?.showModal()}
        >
          <Users
            className="size-4.5 shrink-0 text-[#F97316]"
            aria-hidden="true"
          />
          <span className="text-ink-primary text-[14px] xl:text-[15px] font-bold">
            Join Team / Dashboard
          </span>
        </Button>

        <Link href="/sponsor" className="w-full">
          <Button variant="secondary" className={UNIFORM_BTN_CLASS}>
            <Handshake
              className="size-4.5 shrink-0 text-[#F97316]"
              aria-hidden="true"
            />
            <span className="text-ink-primary text-[14px] xl:text-[15px] font-bold">
              Become a Sponsor
            </span>
          </Button>
        </Link>

        <Link href="/volunteer" className="w-full">
          <Button variant="secondary" className={UNIFORM_BTN_CLASS}>
            <Megaphone
              className="size-4.5 shrink-0 text-[#F97316]"
              aria-hidden="true"
            />
            <span className="text-ink-primary text-[14px] xl:text-[15px] font-bold">
              Join as a Volunteer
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
        className="relative m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface-card text-ink-primary border-2 border-border-gold p-6 sm:p-8 shadow-2xl text-left"
      >
        <form method="dialog">
          <button
            value="close"
            aria-label="Close modal"
            className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink-accent hover:bg-surface-tint transition-colors cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </form>

        <span className="inline-block px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold tracking-wider uppercase mb-3 border border-[#F97316]/35">
          Registrations Open
        </span>

        <h2
          id="hero-team-modal-title"
          className="font-averta-std text-2xl sm:text-3xl text-ink-primary font-bold leading-tight mb-2"
        >
          {EVENT_CONFIG.name} Portal
        </h2>

        <p className="font-averta-std text-ink-secondary text-sm sm:text-base leading-relaxed mb-4">
          Solo participation &amp; teams of up to 4 builders allowed. Register
          via PhonePe and invite teammates instantly via WhatsApp or link.
        </p>

        <div className="rounded-xl bg-surface-elevated border border-border-subtle p-4 space-y-2 text-sm text-ink-primary mb-5">
          <p>
            <span className="font-semibold">Ticket Fee:</span>{' '}
            <span className="text-ink-secondary">
              {EVENT_CONFIG.registrationFeeStatus}
            </span>
          </p>
          <p>
            <span className="font-semibold">Dates &amp; Venue:</span>{' '}
            <span className="text-ink-secondary">
              {EVENT_CONFIG.datesStatus} ({EVENT_CONFIG.location})
            </span>
          </p>
          <p>
            <span className="font-semibold">Enquiries:</span>{' '}
            <a
              href={EVENT_CONFIG.contact.phoneHref}
              className="text-ink-accent font-semibold hover:underline"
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
                <span className="font-semibold text-ink-primary">
                  Dashboard
                </span>
              </Button>
            </Link>
            <Link href="/interest" onClick={() => modalRef.current?.close()}>
              <Button
                variant="secondary"
                className="w-full py-2.5 px-3 flex items-center justify-center gap-1.5 text-sm"
              >
                <span className="font-semibold text-ink-primary">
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
