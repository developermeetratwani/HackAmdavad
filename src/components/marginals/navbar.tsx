'use client';

import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import { EVENT_CONFIG } from '@/config/event';
import { logo, navItems } from '@/config/marginals';
import Typography from '../Typography';
import Button from '../ui/button';

const SCROLL_OFFSET = 80;

const scrollToId = (targetId: string) => {
  const element = document.getElementById(targetId);
  if (element) {
    const elementPosition =
      element.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: Math.max(0, elementPosition - SCROLL_OFFSET),
      behavior: 'smooth',
    });
  }
};

const primaryAnchors = navItems.filter((item) => item.href.startsWith('/#'));

function DesktopNavbar({
  isBlackSection,
  onNavigate,
  uiAuthState,
}: {
  isBlackSection: boolean;
  onNavigate: (href: string) => void;
  uiAuthState: 'guest' | 'user' | 'leader';
}) {
  const linkColorClass = isBlackSection
    ? 'text-[#F7F0E4] hover:text-[#FB923C]'
    : 'text-ink-primary hover:text-ink-accent';
  const accountHref =
    uiAuthState === 'leader'
      ? '/dashboard'
      : uiAuthState === 'user'
        ? '/portal'
        : '/login';
  const accountLabel =
    uiAuthState === 'leader'
      ? 'My Dashboard'
      : uiAuthState === 'user'
        ? 'My Portal'
        : 'Login';

  return (
    <div className="hidden xl:flex w-full items-center justify-between gap-4 h-16 flex-nowrap">
      {/* Left: Brand Logo */}
      <Link href={logo.href} className="flex items-center shrink-0">
        <Image
          src={logo.src}
          alt={logo.alt}
          width={logo.width}
          height={logo.height}
          className="h-10 w-auto object-contain"
          priority
        />
      </Link>

      {/* Center: Clean Single-Line Section & Portal Links */}
      <div className="flex items-center justify-center gap-2 2xl:gap-4 flex-nowrap min-w-0">
        {primaryAnchors.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onNavigate(item.href);
            }}
            className={`px-2 py-1.5 rounded-lg font-averta-std text-[13px] 2xl:text-sm font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${linkColorClass}`}
          >
            {item.name}
          </button>
        ))}

        <span
          aria-hidden="true"
          className={`h-4 w-px mx-1 shrink-0 ${
            isBlackSection ? 'bg-[#D4A853]/35' : 'bg-border-subtle'
          }`}
        />

        <Link
          href="/volunteer"
          className={`px-2 py-1.5 rounded-lg font-averta-std text-[13px] 2xl:text-sm font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 ${linkColorClass}`}
        >
          Volunteers
        </Link>

        <Link
          href="/join"
          className={`px-2 py-1.5 rounded-lg font-averta-std text-[13px] 2xl:text-sm font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 ${linkColorClass}`}
        >
          Join
        </Link>

        <Link
          href="/sponsor"
          className={`px-2 py-1.5 rounded-lg font-averta-std text-[13px] 2xl:text-sm font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 ${linkColorClass}`}
        >
          Sponsor
        </Link>
      </div>

      {/* Right: Login / Account & Primary Register CTA */}
      <div className="flex items-center gap-2.5 shrink-0">
        <Link
          href={accountHref}
          className={`inline-flex items-center justify-center h-10 px-5 rounded border-2 text-sm font-bold transition-transform active:translate-y-0.5 duration-150 whitespace-nowrap shrink-0 ${
            isBlackSection
              ? 'border-[#D4A853] bg-[#1F1B18] text-[#F7F0E4] shadow-[0px_4px_0px_0px_#D4A853] hover:text-[#FB923C]'
              : 'border-[#171717] bg-[#FFF9F0] text-[#171717] shadow-[0px_4px_0px_0px_#171717] hover:bg-[#FFEDD5]'
          }`}
        >
          {accountLabel}
        </Link>
        <Link href="/register" className="shrink-0">
          <Button
            variant="primary"
            className="h-10 px-4 text-sm font-bold flex items-center justify-center whitespace-nowrap"
          >
            <span className="text-white">Register (₹99)</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}

function MobileNavbar({
  isOpen,
  setIsOpen,
  isBlackSection,
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isBlackSection: boolean;
}) {
  return (
    <div className="flex xl:hidden w-full items-center justify-between h-14">
      <Link
        href={logo.href}
        className="flex items-center shrink-0"
        onClick={() => setIsOpen(false)}
      >
        <Image
          src={logo.src}
          alt={logo.alt}
          width={116}
          height={40}
          className="h-9 w-auto object-contain"
          priority
        />
      </Link>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          aria-controls="mobile-nav-drawer"
          className={`z-50 p-2 rounded-lg transition-colors duration-200 cursor-pointer ${
            isOpen
              ? 'text-ink-primary'
              : isBlackSection
                ? 'text-[#F7F0E4]'
                : 'text-ink-primary'
          }`}
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </div>
  );
}

function MobileNavDrawer({
  isOpen,
  setIsOpen,
  onNavigate,
  uiAuthState,
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onNavigate: (href: string) => void;
  uiAuthState: 'guest' | 'user' | 'leader';
}) {
  const accountHref =
    uiAuthState === 'leader'
      ? '/dashboard'
      : uiAuthState === 'user'
        ? '/portal'
        : '/login';
  const accountLabel =
    uiAuthState === 'leader'
      ? 'Open Team Dashboard'
      : uiAuthState === 'user'
        ? 'Open My Portal'
        : 'Login / Sign Up';
  return (
    /* Rendered outside <nav> because backdrop-blur creates a containing block that clips fixed children */
    <div
      id="mobile-nav-drawer"
      aria-hidden={!isOpen}
      className={`fixed inset-x-0 top-14 bottom-0 bg-surface-page z-[55] overflow-y-auto flex flex-col justify-between px-6 py-8 transition-all duration-250 ease-out xl:hidden border-t border-border-subtle ${
        isOpen
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 -translate-y-3 pointer-events-none'
      }`}
    >
      <div className="grid grid-cols-2 gap-3 max-w-md w-full mx-auto">
        {navItems.map((item) =>
          item.href.startsWith('/#') ? (
            <button
              key={item.name}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.href);
                setIsOpen(false);
              }}
              className="px-4 py-3 rounded-xl bg-surface-card border border-border-subtle text-left hover:border-[#F97316] transition-colors cursor-pointer"
            >
              <Typography.P className="text-ink-primary text-sm font-semibold mb-0">
                {item.name}
              </Typography.P>
            </button>
          ) : (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setIsOpen(false)}
              className={`px-4 py-3 rounded-xl border text-sm font-bold transition-colors ${
                item.href === '/register'
                  ? 'col-span-2 text-center rounded bg-[#F97316] text-white border-2 border-[#171717] shadow-[0px_4px_0px_0px_#171717,inset_0_0_0_2px_#FB923C]'
                  : 'bg-surface-tint text-ink-accent border-[#F97316]/35 hover:border-[#F97316]'
              }`}
            >
              {item.name}
            </Link>
          )
        )}
      </div>

      <div className="pt-8 mt-6 border-t border-border-subtle flex flex-col items-center gap-3 w-full max-w-md mx-auto">
        <Link
          href={accountHref}
          className="w-full"
          onClick={() => setIsOpen(false)}
        >
          <Button
            variant="secondary"
            className="w-full h-12 flex flex-row items-center justify-center"
          >
            <span className="text-ink-primary font-bold text-base">
              {accountLabel}
            </span>
          </Button>
        </Link>
        <Link
          href="/sponsor"
          className="w-full"
          onClick={() => setIsOpen(false)}
        >
          <Button
            variant="secondary"
            className="w-full h-12 flex flex-row items-center justify-center"
          >
            <span className="text-ink-primary font-semibold text-sm">
              Become a Sponsor
            </span>
          </Button>
        </Link>

        <a
          href={EVENT_CONFIG.contact.phoneHref}
          className="inline-flex items-center text-xs sm:text-sm font-semibold text-ink-secondary hover:text-ink-accent mt-1"
        >
          <span className="whitespace-nowrap">
            {EVENT_CONFIG.contact.primaryName}: {EVENT_CONFIG.contact.phone}
          </span>
        </a>
      </div>
    </div>
  );
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isBlackSection, setIsBlackSection] = useState(false);
  const [uiAuthState, setUiAuthState] = useState<'guest' | 'user' | 'leader'>(
    'guest'
  );
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)ah27_ui_auth=(leader|user)/);
    setUiAuthState(match ? (match[1] as 'leader' | 'user') : 'guest');
  }, [pathname]);

  const handleNavigate = (href: string) => {
    if (href.startsWith('/#')) {
      const targetId = href.substring(2);
      if (pathname !== '/') {
        router.push('/#' + targetId);
        return;
      }
      scrollToId(targetId);
    } else {
      router.push(href);
    }
  };

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleScroll = () => {
      if (pathname !== '/') {
        setIsBlackSection(false);
        return;
      }
      const blackSections = ['sponsors', 'team', 'faqs'];
      const probeY = 72; // Under fixed navbar center

      let overBlack = false;
      for (const sectionId of blackSections) {
        const element = document.getElementById(sectionId);
        if (!element) continue;
        const rect = element.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          overBlack = true;
          break;
        }
      }
      setIsBlackSection(overBlack);
    };

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  return (
    <>
      <nav
        aria-label="Main navigation"
        className={`fixed top-0 left-0 w-full z-[60] border-b transition-colors duration-200 ${
          isOpen
            ? 'bg-surface-page border-border-subtle'
            : isBlackSection
              ? 'bg-[#0C0B0A] border-[#D4A853]/35'
              : 'bg-surface-nav border-border-subtle/85'
        }`}
      >
        <div className="px-4 sm:px-6 xl:px-8 max-w-[1440px] mx-auto">
          <DesktopNavbar
            isBlackSection={isBlackSection}
            onNavigate={handleNavigate}
            uiAuthState={uiAuthState}
          />
          <MobileNavbar
            isOpen={isOpen}
            setIsOpen={setIsOpen}
            isBlackSection={isBlackSection}
          />
        </div>
      </nav>
      <MobileNavDrawer
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        onNavigate={handleNavigate}
        uiAuthState={uiAuthState}
      />
    </>
  );
}
