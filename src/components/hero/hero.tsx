'use client';

import React from 'react';

import { AmdavadHero } from '@/components/hero/amdavadHero';
import Clouds from '@/components/hero/clouds';
import { HeroMobile } from '@/components/hero/heroMobile';

export default function Hero() {
  return (
    <section
      id="hero"
      className="relative w-full bg-surface-page/80 flex flex-col justify-between overflow-x-clip pt-16"
    >
      <div className="hidden lg:flex justify-center items-center w-full">
        <AmdavadHero />
      </div>

      <div className="block lg:hidden w-full">
        <HeroMobile />
      </div>

      <Clouds />
    </section>
  );
}
