'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'color-scheme';
const LEGACY_KEY = 'ah-theme';

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readStoredPreference(): 'light' | 'dark' | null {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy === 'light' || legacy === 'dark') {
      window.localStorage.setItem(STORAGE_KEY, legacy);
      window.localStorage.removeItem(LEGACY_KEY);
      return legacy;
    }
  } catch {
    // Ignore storage access errors (e.g. private browsing restrictions)
  }
  return null;
}

function applyScheme(pref: 'light' | 'dark' | null): boolean {
  const sysDark = getSystemDark();
  const resolvedDark = pref === 'dark' || (pref !== 'light' && sysDark);

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', pref ?? 'light dark');
  }

  document.documentElement.classList.toggle('dark', resolvedDark);
  document.documentElement.classList.toggle('light', pref === 'light');
  return resolvedDark;
}

export default function ThemeToggle({
  inverted = false,
  className = '',
}: {
  inverted?: boolean;
  className?: string;
}) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(applyScheme(readStoredPreference()));

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => {
      // Only update visual class if following system default (never drop explicit pin)
      setIsDark(applyScheme(readStoredPreference()));
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) {
        setIsDark(applyScheme(readStoredPreference()));
      }
    };

    media.addEventListener('change', onMediaChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', onMediaChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleTheme = () => {
    const sysDark = getSystemDark();
    const currentlyDark =
      readStoredPreference() === 'dark' ||
      (readStoredPreference() !== 'light' && sysDark);
    const target: 'light' | 'dark' = currentlyDark ? 'light' : 'dark';
    const targetIsDark = target === 'dark';

    // Remove override if returning to current system preference
    const nextStored: 'light' | 'dark' | null =
      targetIsDark === sysDark ? null : target;

    try {
      if (nextStored === null) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, nextStored);
      }
      window.localStorage.removeItem(LEGACY_KEY);
    } catch {
      // Theme still applies to current session even if storage is blocked
    }

    setIsDark(applyScheme(nextStored));
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-full border transition-all duration-200 cursor-pointer shrink-0 ${
        inverted
          ? 'bg-[#24211E] border-[#D4A853]/50 text-[#F7F0E4] hover:border-[#F97316] hover:text-[#FB923C]'
          : 'bg-surface-card border-border-gold/70 text-ink-primary hover:border-[#F97316] hover:text-ink-accent shadow-xs'
      } ${className}`}
    >
      <span className="theme-icon-sun items-center justify-center">
        <Sun className="size-4 text-[#FB923C]" aria-hidden="true" />
      </span>
      <span className="theme-icon-moon items-center justify-center">
        <Moon className="size-4 text-[#EA580C]" aria-hidden="true" />
      </span>
    </button>
  );
}
