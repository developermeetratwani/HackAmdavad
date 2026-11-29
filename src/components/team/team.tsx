'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import Image from 'next/image';
import { PhoneCall, User } from 'lucide-react';
import { organizersData, teamConfig } from '@/config/team';
import { Organizer } from '@/types/event';
import Typography from '../Typography';

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

/**
 * Generates an ordered 4x4 Bayer color-dithered data URL matching the
 * pixelated retro stamp effect, preserving original colors while adding
 * crisp ordered luminance dithering.
 */
function renderBayerDither(img: HTMLImageElement, targetPx = 124): string | null {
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
  const sy = 0; // align top-cropped portrait (object-top)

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

      data[idx] = Math.min(255, Math.round(255 * (r * gain * 0.9 + quantized * liftBias)));
      data[idx + 1] = Math.min(255, Math.round(255 * (g * gain * 0.9 + quantized * liftBias)));
      data[idx + 2] = Math.min(255, Math.round(255 * (b * gain * 0.9 + quantized * liftBias)));
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

function TeamStampCard({
  organizer,
  index,
}: {
  organizer: Organizer;
  index: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const ditherOverlayRef = useRef<HTMLImageElement>(null);
  const [ditherSrc, setDitherSrc] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  const stampColor = organizer.stampColor || '#F97316';

  useEffect(() => {
    if (!organizer.image) return;
    let cancelled = false;
    const img = new window.Image();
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
    return () => {
      cancelled = true;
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
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    const rx = (0.5 - (e.clientY - rect.top) / rect.height) * 6;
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
      ref={cardRef}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay: index * 0.1 }}
      onPointerMove={handleCardPointerMove}
      onPointerLeave={handleCardPointerLeave}
      className="team-card group rounded-2xl border border-[#D4A853]/35 bg-[#1E1C1A] p-5 flex flex-col justify-between shadow-[0_14px_35px_-15px_rgba(0,0,0,0.65)] hover:border-[#D4A853] hover:shadow-[0_20px_45px_-12px_rgba(249,115,22,0.28)]"
    >
      {/* Perforated Postage-Stamp Frame */}
      <div
        className="team-stamp-frame relative px-4 pt-3.5 pb-3.5 mb-5"
        style={{ backgroundColor: stampColor }}
      >
        {/* Top Stamp Header with Punch Holes */}
        <div className="relative z-10 flex items-center justify-between px-1 mb-2.5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#1E1C1A] inline-block shrink-0" />
          <span className="font-mono text-[11px] sm:text-xs font-bold tracking-[0.22em] text-white uppercase">
            {organizer.staffCode || `STAFF : 27-0${index + 1}`}
          </span>
          <span className="w-3.5 h-3.5 rounded-full bg-[#1E1C1A] inline-block shrink-0" />
        </div>

        {/* Inner Portrait Container with Bayer Pixel Dither + Hover Clear Reveal */}
        <div
          ref={photoRef}
          onPointerMove={handlePhotoPointerMove}
          onClick={() => setRevealed((prev) => !prev)}
          title="Hover or tap to reveal clear portrait"
          className={`team-photo-box relative z-10 aspect-square w-full rounded-[4px] overflow-hidden bg-white shadow-inner cursor-crosshair select-none ${
            revealed ? 'is-revealed' : ''
          }`}
        >
          {organizer.image ? (
            <>
              <Image
                src={organizer.image}
                alt={organizer.name}
                fill
                sizes="(max-width: 768px) 90vw, 320px"
                className="object-cover object-top"
                priority={index === 0}
              />
              {ditherSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  ref={ditherOverlayRef}
                  src={ditherSrc}
                  alt=""
                  aria-hidden="true"
                  className="team-dither-top"
                />
              )}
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
}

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
        {organizersData.map((organizer, idx) => (
          <TeamStampCard key={organizer.id} organizer={organizer} index={idx} />
        ))}
      </div>
    </section>
  );
}
