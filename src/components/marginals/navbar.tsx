'use client';

import { useEffect, useState } from 'react';
import { Handshake, Menu, PhoneCall, X } from 'lucide-react';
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
      element.getBoundingClientRect().top + window.pageYOffset;
    const offsetPosition = elementPosition - SCROLL_OFFSET;

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth',
    });
  }
};

function DesktopNavbar({
  isBlackSection,
  onNavigate,
}: {
  isBlackSection: boolean;
  onNavigate: (href: string) => void;
}) {
  return (
    <div className="hidden lg:flex w-full items-center justify-between gap-4 h-16 flex-nowrap">
      {/* Left: Brand Logo */}
      <div className="flex items-center shrink-0">
        <Link href={logo.href} className="flex items-center">
          <Image
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={logo.height}
            className="h-10 w-auto object-contain"
          />
        </Link>
      </div>

      {/* Center: Clean Single-Line Navigation Links */}
      <div className="flex items-center justify-center gap-3 xl:gap-5 flex-nowrap min-w-0">
        {navItems.map((item: { name: string; href: string }) =>
          item.href.startsWith('/#') ? (
            <button
              key={item.name}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.href);
              }}
              className="px-1.5 py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span
                className={`font-averta-std text-[13px] xl:text-sm font-semibold transition-colors duration-200 hover:text-[#F97316] ${
                  isBlackSection
                    ? 'text-[#FFF9F0]'
                    : 'text-[#171717] dark:text-[#FFF9F0]'
                }`}
              >
                {item.name}
              </span>
            </button>
          ) : (
            <Link
              key={item.name}
              href={item.href}
              className="px-2.5 py-1 rounded-full bg-[#FFEDD5] dark:bg-[#F97316]/20 border border-[#F97316]/40 font-averta-std text-[13px] xl:text-sm font-bold text-[#C2410C] dark:text-[#FB923C] hover:bg-[#F97316] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {item.name}
            </Link>
          )
        )}
      </div>

      {/* Right: Structured Become a Sponsor CTA */}
      <div className="flex items-center shrink-0">
        <Link href="/sponsor">
          <Button
            variant="primary"
            className="h-10 px-4 xl:px-5 text-[13px] xl:text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap rounded-lg"
          >
            <Handshake className="size-4 shrink-0 text-white" />
            <span className="text-white">Become a Sponsor</span>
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
  onNavigate,
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isBlackSection: boolean;
  onNavigate: (href: string) => void;
}) {
  return (
    <>
      <div className="flex lg:hidden w-full items-center justify-between h-14">
        <Link href={logo.href} className="flex items-center">
          <Image
            src={logo.src}
            alt={logo.alt}
            width={110}
            height={38}
            className="h-9 w-auto object-contain"
            loading="eager"
          />
        </Link>
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle navigation menu"
          className={`z-50 p-1.5 rounded-md transition-colors duration-300 cursor-pointer ${
            isOpen
              ? 'text-[#171717] dark:text-[#FFF9F0]'
              : isBlackSection
                ? 'text-[#FFF9F0]'
                : 'text-[#171717] dark:text-[#FFF9F0]'
          }`}
        >
          {isOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      <div
        className={`fixed inset-0 bg-[#FFF9F0] dark:bg-[#141210] z-40 flex flex-col justify-center items-center space-y-5 px-6 transition-opacity duration-300 ease-in-out lg:hidden ${
          isOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        {navItems.map((item: { name: string; href: string }) =>
          item.href.startsWith('/#') ? (
            <button
              key={item.name}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.href);
                setIsOpen(false);
              }}
              className="transition-colors cursor-pointer"
            >
              <Typography.P className="text-[#171717] dark:text-[#FFF9F0] text-xl font-semibold text-center hover:text-[#F97316] mb-0">
                {item.name}
              </Typography.P>
            </button>
          ) : (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setIsOpen(false)}
              className="text-[#F97316] text-xl font-bold text-center hover:underline"
            >
              {item.name}
            </Link>
          )
        )}

        <div className="pt-4 flex flex-col items-center gap-3 w-full max-w-xs">
          <Link
            href="/sponsor"
            className="w-full"
            onClick={() => setIsOpen(false)}
          >
            <Button
              variant="primary"
              className="w-full h-12 flex flex-row items-center justify-center gap-2"
            >
              <Handshake className="size-5 text-white" />
              <span className="text-white font-semibold">Become a Sponsor</span>
            </Button>
          </Link>

          <a
            href={EVENT_CONFIG.contact.phoneHref}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#524a40] dark:text-[#E8D5B5] hover:text-[#F97316]"
          >
            <PhoneCall className="size-4 text-[#F97316]" />
            <span>
              {EVENT_CONFIG.contact.primaryName}: {EVENT_CONFIG.contact.phone}
            </span>
          </a>
        </div>
      </div>
    </>
  );
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isBlackSection, setIsBlackSection] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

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
    const handleScroll = () => {
      if (pathname !== '/') {
        setIsBlackSection(false);
        return;
      }
      const blackSections = ['tracks', 'sponsors', 'team', 'faqs'];
      const whiteSections = [
        'hero',
        'about',
        'format',
        'rules',
        'prizes',
        'timeline',
        'footer',
      ];

      const viewportHeight = window.innerHeight;
      const scrollPosition = window.scrollY + viewportHeight / 5;

      let currentSection = '';
      let minDistance = Infinity;

      [...blackSections, ...whiteSections].forEach((sectionId) => {
        const element = document.getElementById(sectionId);
        if (element) {
          const rect = element.getBoundingClientRect();
          const elementTop = rect.top + window.scrollY;
          const elementBottom = elementTop + rect.height;

          if (scrollPosition >= elementTop && scrollPosition <= elementBottom) {
            const distance = Math.abs(
              scrollPosition - (elementTop + rect.height / 2)
            );
            if (distance < minDistance) {
              minDistance = distance;
              currentSection = sectionId;
            }
          }
        }
      });

      setIsBlackSection(blackSections.includes(currentSection));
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
    <nav
      className={`fixed top-0 left-0 w-full z-50 border-b backdrop-blur-md transition-colors duration-300 ${
        isBlackSection
          ? 'bg-[#171717]/95 border-[#D4A853]/25'
          : 'bg-[#FFF9F0]/95 dark:bg-[#171717]/95 border-[#E8D5B5]/80 dark:border-[#D4A853]/25'
      }`}
    >
      <div className="px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto">
        <DesktopNavbar
          isBlackSection={isBlackSection}
          onNavigate={handleNavigate}
        />
        <MobileNavbar
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          isBlackSection={isBlackSection}
          onNavigate={handleNavigate}
        />
      </div>
    </nav>
  );
}
