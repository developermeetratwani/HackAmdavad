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
    <div className="hidden relative lg:flex w-full items-center justify-between py-2 gap-4">
      <div className="flex items-center shrink-0">
        <Link href={logo.href} className="flex items-center">
          <Image
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={logo.height}
            className="h-11 w-auto object-contain"
          />
        </Link>
      </div>

      <div className="flex gap-[1.8vw] justify-center items-center flex-wrap">
        {navItems.map((item: { name: string; href: string }) =>
          item.href.startsWith('/#') ? (
            <button
              key={item.name}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.href);
              }}
              className="transition-colors cursor-pointer hover:text-[#F97316]"
            >
              <span
                className="font-averta-std text-sm xl:text-base text-center font-semibold transition-colors duration-300 hover:text-[#F97316] whitespace-nowrap"
                style={{
                  color: isBlackSection ? '#FFF9F0' : '#171717',
                }}
              >
                {item.name}
              </span>
            </button>
          ) : (
            <Link
              key={item.name}
              href={item.href}
              className="font-averta-std text-sm xl:text-base text-center font-bold text-[#F97316] hover:underline whitespace-nowrap"
            >
              {item.name}
            </Link>
          )
        )}
      </div>

      <div className="shrink-0">
        <Link href="/sponsor">
          <Button
            variant="primary"
            className="px-4 py-1.5 text-xs xl:text-sm font-semibold flex items-center gap-2 whitespace-nowrap"
          >
            <Handshake className="size-4 text-white" />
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
      <div className="flex lg:hidden w-full items-center justify-between h-full py-1">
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
          className="z-50 p-1.5 rounded-md transition-colors duration-300 cursor-pointer"
          style={{
            color: isOpen
              ? '#171717'
              : isBlackSection
                ? '#FFF9F0'
                : '#171717',
          }}
        >
          {isOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      <div
        className={`fixed inset-0 bg-[#FFF9F0] z-40 flex flex-col justify-center items-center space-y-5 px-6 transition-opacity duration-300 ease-in-out lg:hidden ${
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
              <Typography.P className="text-[#171717] text-xl font-semibold text-center hover:text-[#F97316] mb-0">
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
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#524a40] hover:text-[#F97316]"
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
      className="fixed top-0 left-0 w-full z-50 py-1.5 border-b transition-all duration-500 ease-out"
      style={{
        backgroundColor: isBlackSection ? '#171717' : '#FFF9F0',
        borderColor: isBlackSection
          ? 'rgba(212, 168, 83, 0.25)'
          : 'rgba(232, 213, 181, 0.8)',
      }}
    >
      <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto">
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
