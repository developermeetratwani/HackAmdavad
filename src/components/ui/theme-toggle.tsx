'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = window.localStorage.getItem('ah-theme');
    const shouldBeDark = saved === 'dark';
    setIsDark(shouldBeDark);
    document.documentElement.classList.toggle('dark', shouldBeDark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    window.localStorage.setItem('ah-theme', next ? 'dark' : 'light');
  };

  if (!mounted) return null;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border-2 border-[#D4A853] bg-[#FFF9F0] dark:bg-[#1E1C1A] px-3.5 py-2.5 text-xs font-bold text-[#171717] dark:text-[#FFF9F0] shadow-[0_8px_24px_-6px_rgba(23,23,23,0.28)] hover:border-[#F97316] hover:text-[#F97316] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
    >
      {isDark ? (
        <>
          <Sun className="size-4 text-[#F97316]" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="size-4 text-[#F97316]" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );
}
