'use client';

import React from 'react';
import { AhmedabadSkyline } from '@/components/artwork/AhmedabadSkyline';
import { GujaratiPattern } from '@/components/artwork/GujaratiPattern';

/**
 * Renders the dynamically scrolling Ahmedabad cityscape transition
 * (Patang Hotel, Twin Minarets, Sabarmati Riverfront, Atal Bridge,
 * Teen Darwaza, Bhadra Fort, Adalaj Stepwell, Kankaria Lakefront, and Uttarayan kites).
 */
export default function Clouds() {
  return (
    <div className="overflow-x-clip relative z-30 pointer-events-none mt-4 lg:mt-8">
      <AhmedabadSkyline className="w-full" scrollAnimate />
      <div className="bg-[#FFF9F0]">
        <GujaratiPattern className="w-full h-8 opacity-85" />
      </div>
    </div>
  );
}
