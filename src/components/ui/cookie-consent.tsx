'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export const COOKIE_CONSENT_KEY = 'ah27_cookie_consent';
export type CookieConsentChoice = 'all' | 'essential';

export function readCookieConsent(): CookieConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (stored === 'all' || stored === 'essential') return stored;
  } catch {
    // Ignore storage access restrictions
  }
  const match = document.cookie.match(
    /(?:^|;\s*)ah27_cookie_consent=(all|essential)/
  );
  return match ? (match[1] as CookieConsentChoice) : null;
}

export function writeCookieConsent(choice: CookieConsentChoice): void {
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, choice);
  } catch {
    // Ignore storage access restrictions
  }
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_CONSENT_KEY}=${choice}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  window.dispatchEvent(
    new CustomEvent('ah27-cookie-consent-changed', { detail: choice })
  );
}

export function openCookiePreferences(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ah27-open-cookie-banner'));
  }
}

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing) {
      setVisible(true);
    }
    const handleOpen = () => setVisible(true);
    window.addEventListener('ah27-open-cookie-banner', handleOpen);
    return () => {
      window.removeEventListener('ah27-open-cookie-banner', handleOpen);
    };
  }, []);

  if (!visible) return null;

  const choose = (choice: CookieConsentChoice) => {
    writeCookieConsent(choice);
    setVisible(false);
  };

  return (
    <aside
      role="dialog"
      aria-label="Cookie and privacy preferences"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:max-w-md z-[70] rounded-2xl border-2 border-border-gold bg-surface-card p-4 sm:p-5 shadow-[0_18px_42px_-12px_rgba(23,23,23,0.38)]"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck
          className="size-5 text-[#F97316] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-2.5 min-w-0">
          <p className="text-xs sm:text-[13px] font-bold text-ink-primary">
            Cookies &amp; Privacy (India DPDP Act, 2023)
          </p>
          <p className="text-[11px] sm:text-xs text-ink-secondary leading-relaxed">
            We use essential <code>HttpOnly</code> cookies to keep your login,
            team dashboard, and Razorpay checkout secure. Optional analytics
            only load if you accept. Read our{' '}
            <Link
              href="/privacy"
              className="text-ink-accent font-semibold underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
          <div className="flex flex-wrap gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => choose('all')}
              className="flex-1 min-w-[120px] min-h-[38px] px-3.5 py-2 rounded-xl bg-[#F97316] hover:bg-[#ea580c] text-white text-xs font-extrabold border-2 border-ink-primary/70 cursor-pointer"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => choose('essential')}
              className="flex-1 min-w-[120px] min-h-[38px] px-3.5 py-2 rounded-xl bg-surface-page hover:border-[#F97316] text-ink-primary text-xs font-bold border-2 border-border-gold cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
