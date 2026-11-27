'use client';

import React, { useEffect, useState } from 'react';

import { AmdavadHero } from '@/components/hero/amdavadHero';
import Clouds from '@/components/hero/clouds';
import { HeroMobile } from '@/components/hero/heroMobile';

export default function Hero() {
  const [padCheck, setPadCheck] = useState(false);

  useEffect(() => {
    const checkScreen = () =>
      setPadCheck(window.innerHeight > window.innerWidth);
    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);

  return (
    <section
      id="hero"
      className="relative w-full bg-[#FFF9F0] flex flex-col justify-between overflow-x-clip pt-12 lg:pt-8"
    >
      <div className={`hidden ${padCheck ? '' : 'lg:flex'} justify-center items-center`}>
        <AmdavadHero />
      </div>

      <div className={`pt-6 ${padCheck ? '' : 'lg:hidden'}`}>
        <HeroMobile />
      </div>

      <Clouds />
    </section>
  );
}
