'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import Image from 'next/image';

import { logo } from '@/config/marginals';

interface LogoMetrics {
  heroWrapper: HTMLElement;
  navLink: HTMLElement;
  startCenterX: number;
  startCenterY: number;
  startWidth: number;
  startHeight: number;
  endCenterX: number;
  endCenterY: number;
  endScale: number;
  dockDistance: number;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function findVisibleElement(selector: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(selector);
  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return el;
    }
  }
  return null;
}

function setNavLogoVisible(navLink: HTMLElement, visible: boolean) {
  navLink.style.opacity = visible ? '1' : '0';
  navLink.style.pointerEvents = visible ? 'auto' : 'none';
}

function resetAllLogoStyles() {
  document.querySelectorAll<HTMLElement>('[data-nav-logo]').forEach((el) => {
    el.style.opacity = '';
    el.style.pointerEvents = '';
  });
  document.querySelectorAll<HTMLElement>('[data-hero-logo]').forEach((el) => {
    el.style.opacity = '';
  });
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function ScrollDockLogo({
  isMenuOpen,
}: {
  isMenuOpen: boolean;
}) {
  const floatingRef = useRef<HTMLDivElement | null>(null);
  const metricsRef = useRef<LogoMetrics | null>(null);
  const isMenuOpenRef = useRef(isMenuOpen);
  isMenuOpenRef.current = isMenuOpen;

  useIsomorphicLayoutEffect(() => {
    const floatingEl = floatingRef.current;
    if (!floatingEl) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let retryRafId = 0;

    const hideFloating = () => {
      floatingEl.style.opacity = '0';
      floatingEl.style.visibility = 'hidden';
    };

    const measure = (): LogoMetrics | null => {
      const heroWrapper = findVisibleElement('[data-hero-logo]');
      const navLink = findVisibleElement('[data-nav-logo]');
      if (!heroWrapper || !navLink) return null;

      const heroImg = heroWrapper.querySelector('img') ?? heroWrapper;
      const navImg = navLink.querySelector('img') ?? navLink;
      const heroRect = heroImg.getBoundingClientRect();
      const navRect = navImg.getBoundingClientRect();
      if (
        heroRect.width === 0 ||
        heroRect.height === 0 ||
        navRect.width === 0 ||
        navRect.height === 0
      ) {
        return null;
      }

      const scrollY = window.scrollY;
      const startTopDoc = heroRect.top + scrollY;
      const startCenterX = heroRect.left + heroRect.width / 2;
      const startCenterY = startTopDoc + heroRect.height / 2;
      const endCenterX = navRect.left + navRect.width / 2;
      const endCenterY = navRect.top + navRect.height / 2;
      const endScale = Math.min(
        navRect.width / heroRect.width,
        navRect.height / heroRect.height
      );
      const dockDistance = Math.max(
        240,
        Math.round((startTopDoc - navRect.top) * 2.4)
      );

      floatingEl.style.width = `${heroRect.width}px`;
      floatingEl.style.height = `${heroRect.height}px`;

      return {
        heroWrapper,
        navLink,
        startCenterX,
        startCenterY,
        startWidth: heroRect.width,
        startHeight: heroRect.height,
        endCenterX,
        endCenterY,
        endScale,
        dockDistance,
      };
    };

    const applyFrame = () => {
      const metrics = metricsRef.current;
      if (!metrics) {
        hideFloating();
        return;
      }

      const {
        heroWrapper,
        navLink,
        startCenterX,
        startCenterY,
        startWidth,
        startHeight,
        endCenterX,
        endCenterY,
        endScale,
        dockDistance,
      } = metrics;

      // Ensure any inactive breakpoint nav logo stays clean.
      document
        .querySelectorAll<HTMLElement>('[data-nav-logo]')
        .forEach((el) => {
          if (el !== navLink) {
            el.style.opacity = '';
            el.style.pointerEvents = '';
          }
        });
      document
        .querySelectorAll<HTMLElement>('[data-hero-logo]')
        .forEach((el) => {
          if (el !== heroWrapper) {
            el.style.opacity = '';
          }
        });

      if (isMenuOpenRef.current) {
        hideFloating();
        heroWrapper.style.opacity = '1';
        setNavLogoVisible(navLink, true);
        return;
      }

      const scrollY = Math.max(0, window.scrollY);

      if (motionQuery.matches) {
        hideFloating();
        const docked = scrollY >= dockDistance * 0.6;
        heroWrapper.style.opacity = docked ? '0' : '1';
        setNavLogoVisible(navLink, docked);
        return;
      }

      const rawProgress = Math.min(1, scrollY / dockDistance);

      if (rawProgress <= 0) {
        hideFloating();
        heroWrapper.style.opacity = '1';
        setNavLogoVisible(navLink, false);
        return;
      }

      if (rawProgress >= 1) {
        hideFloating();
        heroWrapper.style.opacity = '0';
        setNavLogoVisible(navLink, true);
        return;
      }

      const eased = easeInOutCubic(rawProgress);
      const cx = startCenterX + (endCenterX - startCenterX) * eased;
      const cy = startCenterY + (endCenterY - startCenterY) * eased;
      const scale = 1 + (endScale - 1) * eased;
      const tx = cx - startWidth / 2;
      const ty = cy - startHeight / 2;

      heroWrapper.style.opacity = '0';
      setNavLogoVisible(navLink, false);
      floatingEl.style.visibility = 'visible';
      floatingEl.style.opacity = '1';
      floatingEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
    };

    const remeasureAndApply = () => {
      metricsRef.current = measure();
      applyFrame();
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (!metricsRef.current) {
          metricsRef.current = measure();
        }
        applyFrame();
      });
    };

    const onResize = () => {
      remeasureAndApply();
    };

    const onMotionChange = () => {
      applyFrame();
    };

    remeasureAndApply();
    if (!metricsRef.current) {
      retryRafId = window.requestAnimationFrame(remeasureAndApply);
    }

    const heroSection = document.getElementById('hero');
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && heroSection
        ? new ResizeObserver(() => remeasureAndApply())
        : null;
    if (resizeObserver && heroSection) {
      resizeObserver.observe(heroSection);
    }

    const heroImgElements = document.querySelectorAll<HTMLImageElement>(
      '[data-hero-logo] img'
    );
    const onImgLoad = () => remeasureAndApply();
    heroImgElements.forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', onImgLoad, { once: true });
      }
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    motionQuery.addEventListener('change', onMotionChange);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (retryRafId) window.cancelAnimationFrame(retryRafId);
      resizeObserver?.disconnect();
      heroImgElements.forEach((img) => {
        img.removeEventListener('load', onImgLoad);
      });
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      motionQuery.removeEventListener('change', onMotionChange);
      resetAllLogoStyles();
    };
  }, [isMenuOpen]);

  return (
    <div
      ref={floatingRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[70] pointer-events-none select-none origin-center will-change-transform"
      style={{
        opacity: 0,
        visibility: 'hidden',
      }}
    >
      <Image
        src={logo.src}
        alt=""
        width={320}
        height={110}
        loading="eager"
        decoding="async"
        className="block w-full h-full object-contain"
      />
    </div>
  );
}
