'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cardTransition, LUXURY_EASE, SECTION_VIEWPORT } from '@/lib/motion';
import Image from 'next/image';
import Link from 'next/link';
import { X } from 'lucide-react';
import { organizersData, teamConfig } from '@/config/team';
import { Organizer } from '@/types/event';
import { StyledName } from '@/components/ui/styled-name';

const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Generates an ordered 4x4 Bayer color-dithered data URL matching the
 * retro pixelated stamp effect that reveals crystal-clear under the cursor.
 */
function renderBayerDither(
  img: HTMLImageElement,
  targetPx = 124
): string | null {
  if (!img.naturalWidth || !img.naturalHeight) return null;

  const w = targetPx;
  const h = targetPx;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const side = Math.min(nw, nh);
  const sx = (nw - side) / 2;
  const sy = 0;

  ctx.drawImage(img, sx, sy, side, side, 0, 0, w, h);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }

  const data = imageData.data;
  const liftBias = 0.1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const adj = Math.max(0, Math.min(1, (lum - 0.5) * 0.75 + 0.5 + 0.04));
      const threshold = (BAYER_4X4[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      const scaled = adj * 4;
      const quantized = Math.min(
        1,
        Math.floor(scaled + (scaled % 1 > threshold ? 1 : 0)) / 4
      );
      const gain = quantized / Math.max(adj, 0.001);

      data[idx] = Math.min(
        255,
        Math.round(255 * (r * gain * 0.9 + quantized * liftBias))
      );
      data[idx + 1] = Math.min(
        255,
        Math.round(255 * (g * gain * 0.9 + quantized * liftBias))
      );
      data[idx + 2] = Math.min(
        255,
        Math.round(255 * (b * gain * 0.9 + quantized * liftBias))
      );
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

function TeamStampCard({
  organizer,
  index,
  onSelect,
}: {
  organizer: Organizer;
  index: number;
  onSelect: (member: Organizer) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const ditherOverlayRef = useRef<HTMLImageElement>(null);
  const [ditherSrc, setDitherSrc] = useState<string | null>(null);

  const stampColor = organizer.stampColor || '#F97316';
  const isLightStamp =
    stampColor.toUpperCase() === '#FBBC05' ||
    stampColor.toUpperCase() === '#FACC15' ||
    stampColor.toUpperCase() === '#D4A853';
  const stampTextClass = isLightStamp ? 'text-[#171717]' : 'text-white';
  const isKavyaan = organizer.id === 'kavyaan-peswani';
  const isUtkarsh = organizer.id === 'utkarsh-barad';

  useEffect(() => {
    if (!organizer.image) return;
    const target = photoRef.current;
    if (!target) return;

    let cancelled = false;
    let started = false;

    const runDither = () => {
      if (cancelled || started || !organizer.image) return;
      started = true;
      const img = new window.Image();
      img.decoding = 'async';
      img.src = organizer.image;
      const generate = () => {
        if (cancelled) return;
        const boxW = photoRef.current?.getBoundingClientRect().width || 240;
        const grid = Math.min(136, Math.max(96, Math.round(boxW * 0.48)));
        const url = renderBayerDither(img, grid);
        if (url && !cancelled) setDitherSrc(url);
      };
      if (img.complete && img.naturalWidth) {
        generate();
      } else {
        img.onload = generate;
      }
    };

    if (typeof IntersectionObserver === 'undefined') {
      runDither();
      return () => {
        cancelled = true;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          runDither();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(target);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [organizer.image]);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 9;
    const rx = (0.5 - (e.clientY - rect.top) / rect.height) * 7;
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
  };

  const handleCardPointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.removeProperty('--rx');
    el.style.removeProperty('--ry');
  };

  const handlePhotoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = photoRef.current;
    const overlay = ditherOverlayRef.current;
    if (!box || !overlay) return;
    const rect = box.getBoundingClientRect();
    overlay.style.setProperty('--mtx', `${e.clientX - rect.left}px`);
    overlay.style.setProperty('--mty', `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={SECTION_VIEWPORT}
      transition={cardTransition(index)}
      className="h-full"
    >
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => onSelect(organizer)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(organizer);
          }
        }}
        onPointerMove={handleCardPointerMove}
        onPointerLeave={handleCardPointerLeave}
        aria-label={`View full profile for ${organizer.name}`}
        className="team-card group h-full cursor-pointer rounded-2xl border border-[#D4A853]/35 bg-[#1F1B18] p-4 sm:p-5 flex flex-col shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)] hover:border-[#F97316]/85 hover:shadow-[0_22px_48px_-12px_rgba(249,115,22,0.3)] focus:outline-none focus:ring-2 focus:ring-[#F97316]"
      >
        {/* Perforated Postage-Stamp Frame */}
        <div
          className="team-stamp-frame relative px-3.5 pt-3 pb-3 mb-4"
          style={{ backgroundColor: stampColor }}
        >
          {/* Top Stamp Header with Punch Holes */}
          <div className="relative z-10 flex items-center justify-between px-1 mb-2.5">
            <span className="w-3.5 h-3.5 rounded-full bg-[#1F1B18] inline-block shrink-0" />
            <span
              className={`font-mono text-[11px] font-bold tracking-[0.2em] uppercase ${stampTextClass}`}
            >
              {organizer.staffCode || `STAFF : 27-0${index + 1}`}
            </span>
            <span className="w-3.5 h-3.5 rounded-full bg-[#1F1B18] inline-block shrink-0" />
          </div>

          {/* Inner Square Portrait with Bayer Pixel Dither + Hover Spotlight Reveal */}
          <div
            ref={photoRef}
            onPointerMove={handlePhotoPointerMove}
            className="team-photo-box relative z-10 aspect-square w-full rounded-[4px] overflow-hidden bg-white shadow-inner"
          >
            {organizer.image ? (
              <>
                <Image
                  src={organizer.image}
                  alt={`${organizer.name}, ${organizer.role} at Amdavad Hacks 2027`}
                  fill
                  sizes="(max-width: 768px) 90vw, 380px"
                  className={
                    isKavyaan || isUtkarsh
                      ? 'object-cover object-center'
                      : 'object-cover object-top'
                  }
                  loading="lazy"
                  decoding="async"
                />
                {ditherSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    ref={ditherOverlayRef}
                    src={ditherSrc}
                    alt=""
                    aria-hidden="true"
                    className={`team-dither-top ${
                      isKavyaan || isUtkarsh ? '!object-center' : ''
                    }`}
                  />
                )}
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#524a40]">
                <span className="text-xs uppercase tracking-widest">
                  Photo Soon
                </span>
              </div>
            )}
          </div>

          {/* Bottom Stamp Role Label */}
          <div className="relative z-10 text-center mt-2.5">
            <span
              className={`font-mono text-[10.5px] font-bold tracking-[0.18em] uppercase line-clamp-1 ${stampTextClass}`}
            >
              {organizer.stampRole || organizer.role}
            </span>
          </div>
        </div>

        {/* Clean Card Footer */}
        <div className="px-1 pb-1 text-left flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-averta-std font-bold text-[#F7F0E4] text-lg sm:text-xl leading-snug">
              <StyledName
                name={organizer.name}
                nicknameClassName="font-cursive-script text-[1.45em] font-normal text-[#FB923C] ml-1 inline-block leading-none tracking-normal"
              />
            </h3>
            <p className="font-averta-std text-xs sm:text-sm font-medium text-[#D9CBB6] mt-1">
              {organizer.role} · Amdavad Hacks
            </p>
            {organizer.email && (
              <p className="font-mono text-[11px] text-[#E5BC66] mt-1.5 truncate">
                {organizer.email}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function MemberProfileModal({
  member,
  onClose,
}: {
  member: Organizer | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!member) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [member, onClose]);

  const stampColor = member?.stampColor || '#F97316';
  const paragraphs = member ? member.bio.split('\n\n').filter(Boolean) : [];
  const isKavyaan = member?.id === 'kavyaan-peswani';
  const isUtkarsh = member?.id === 'utkarsh-barad';

  return (
    <AnimatePresence>
      {member && (
        <motion.div
          key="member-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: LUXURY_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto overscroll-contain"
          style={{ perspective: '1200px' }}
        >
          <motion.div
            key={member.id}
            initial={{ opacity: 0, rotateY: -18, scale: 0.94 }}
            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
            exit={{ opacity: 0, rotateY: 14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${member.name} Details`}
            className="relative w-full max-w-2xl rounded-3xl bg-surface-card text-ink-primary p-6 sm:p-8 shadow-2xl border-2 border-border-gold/70 my-auto"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full border border-border-subtle bg-surface-elevated text-ink-primary flex items-center justify-center hover:bg-[#F97316] hover:text-white hover:border-[#F97316] transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-[210px_1fr] gap-6 items-start">
              {/* Left: Crisp Stamp Portrait */}
              <div
                className="team-stamp-frame relative px-3.5 pt-3 pb-3 mx-auto w-full max-w-[220px]"
                style={{ backgroundColor: stampColor }}
              >
                <div className="relative z-10 flex items-center justify-between px-0.5 mb-2">
                  <span className="w-3 h-3 rounded-full bg-surface-card inline-block shrink-0" />
                  <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-white uppercase">
                    {member.staffCode || 'STAFF'}
                  </span>
                  <span className="w-3 h-3 rounded-full bg-surface-card inline-block shrink-0" />
                </div>

                <div className="relative z-10 aspect-square w-full rounded-[4px] overflow-hidden bg-white">
                  {member.image ? (
                    <Image
                      src={member.image}
                      alt={`${member.name}, ${member.role} at Amdavad Hacks 2027`}
                      fill
                      sizes="220px"
                      className={
                        isKavyaan || isUtkarsh
                          ? 'object-cover object-center'
                          : 'object-cover object-top'
                      }
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#524a40]">
                      <span className="text-[11px] uppercase tracking-widest">
                        Photo Soon
                      </span>
                    </div>
                  )}
                </div>

                <div className="relative z-10 text-center mt-2">
                  <span className="font-mono text-[9.5px] font-bold tracking-[0.16em] text-white/95 uppercase">
                    {member.stampRole || member.role}
                  </span>
                </div>
              </div>

              {/* Right: Full Bio & Details */}
              <div className="flex flex-col text-left pr-2 sm:pr-6">
                <h3 className="font-averta-std font-bold text-ink-primary text-2xl sm:text-3xl leading-tight mb-1">
                  <StyledName
                    name={member.name}
                    nicknameClassName="font-cursive-script text-[1.4em] font-normal text-[#F97316] ml-1.5 inline-block leading-none tracking-normal"
                  />
                </h3>
                <p className="font-averta-std text-sm sm:text-base font-medium text-ink-secondary mb-4">
                  {member.role} · Amdavad Hacks 2027
                </p>

                <div className="rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-5 space-y-3">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink-accent">
                    ROLE &amp; VISION
                  </p>
                  {paragraphs.map((para, i) => (
                    <p
                      key={i}
                      className="font-averta-std text-sm text-ink-secondary leading-relaxed"
                    >
                      {para}
                    </p>
                  ))}
                </div>

                {(member.phone || member.email) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    {member.phone && (
                      <a
                        href={`tel:${member.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center px-4 py-2 rounded-full bg-[#F97316] text-white text-xs sm:text-sm font-semibold hover:bg-[#EA580C] transition-colors"
                      >
                        {member.phone}
                      </a>
                    )}
                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        className="inline-flex items-center px-4 py-2 rounded-full bg-[#171717] text-[#FFF9F0] border border-[#D4A853]/70 text-xs sm:text-sm font-semibold hover:bg-[#27221D] transition-colors"
                      >
                        {member.email}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function OrganizingTeam({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [selectedMember, setSelectedMember] = useState<Organizer | null>(null);

  if (compact) {
    return (
      <section
        id="team"
        className="py-14 md:py-16 px-4 sm:px-8 max-w-4xl mx-auto text-center"
      >
        <div className="rounded-2xl border-2 border-[#D4A853]/70 bg-[#1F1B18] px-6 py-8 sm:px-10 shadow-lg space-y-4">
          <h2 className="font-wc-rough-trad font-normal text-[#F7F0E4] text-[clamp(2.4rem,4.5vw,4rem)] leading-none">
            {teamConfig.heading}
          </h2>
          <p className="text-[#E8D5B5] font-averta-std max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Built by an independent student-led team in Ahmedabad.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/about"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded bg-[#F97316] text-white border-2 border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853,inset_0_0_0_2px_#FB923C] text-sm font-bold hover:brightness-105 active:translate-y-0.5 transition-transform duration-150"
            >
              Meet the Organizers →
            </Link>
            <Link
              href="/volunteer"
              className="text-xs sm:text-sm font-semibold text-[#E5BC66] hover:text-[#FB923C] underline underline-offset-4 transition-colors px-2"
            >
              Join as Volunteer →
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="team"
      className="py-20 md:py-28 px-4 sm:px-8 max-w-7xl mx-auto"
    >
      <div className="text-center mb-14">
        <h2 className="font-wc-rough-trad font-normal text-[#F7F0E4] text-[clamp(2.6rem,5vw,4.8rem)] leading-none mb-4">
          {teamConfig.heading}
        </h2>
        <p className="text-[#E8D5B5] font-averta-std max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          {teamConfig.subheading}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
        {organizersData.map((organizer, idx) => {
          const isOrphanLast =
            organizersData.length % 2 === 1 &&
            idx === organizersData.length - 1;
          return (
            <div
              key={organizer.id}
              className={
                isOrphanLast
                  ? 'md:col-span-2 md:w-[calc(50%-1rem)] md:mx-auto'
                  : undefined
              }
            >
              <TeamStampCard
                organizer={organizer}
                index={idx}
                onSelect={setSelectedMember}
              />
            </div>
          );
        })}
      </div>

      {/* Volunteer & Campus Ambassador Crew CTA */}
      <div className="mt-14 max-w-4xl mx-auto rounded-2xl border-2 border-[#D4A853]/70 bg-[#1F1B18] px-6 py-6 sm:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-lg">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FB923C] mb-1">
            Volunteers &amp; Campus Ambassadors
          </p>
          <h3 className="font-averta-std font-bold text-[#F7F0E4] text-lg sm:text-xl">
            Want to join the Amdavad Hacks 2027 crew or get your affiliate link?
          </h3>
          <p className="font-averta-std text-xs sm:text-sm text-[#D9CBB6] mt-1">
            Apply for Campus Outreach, Tech Ops, Registration Desk, or Media
            Crew and track referred teams live via your personal{' '}
            <code className="font-mono text-[#FDE68A]">/r/CODE</code> link.
          </p>
        </div>
        <Link
          href="/volunteer"
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F97316] text-white font-bold text-sm border-2 border-[#FFF9F0]/20 hover:bg-[#EA580C] transition-colors whitespace-nowrap"
        >
          <span>Join as Volunteer</span>
        </Link>
      </div>

      <MemberProfileModal
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />
    </section>
  );
}
