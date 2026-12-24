import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import React from 'react';

import Hero from '@/components/hero/hero';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildHomeJsonLd } from '@/lib/schema';

const About = dynamic(() => import('@/components/about/about'));
const HackathonFormat = dynamic(
  () => import('@/components/format/hackathon-format')
);
const HackathonGuidelines = dynamic(
  () => import('@/components/guidelines/hackathon-guidelines')
);
const ScrollMarquee = dynamic(() => import('@/components/ui/marquee'));
const Prizes = dynamic(() => import('@/components/prizes/prizes'));
const Timeline = dynamic(() =>
  import('@/components/timeline/timeline').then((m) => m.Timeline)
);
const Sponsors = dynamic(() =>
  import('@/components/sponsors/sponsors').then((m) => m.Sponsors)
);
const OrganizingTeam = dynamic(() => import('@/components/team/team'));
const FaqList = dynamic(() =>
  import('@/components/faq/faq-list').then((m) => m.FaqList)
);
const AsciiLogger = dynamic(() => import('@/components/ASCII/ASCIIlog'));

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
    languages: {
      'en-IN': '/',
      'x-default': '/',
    },
  },
};

export default function Home() {
  return (
    <>
      <JsonLd data={buildHomeJsonLd()} />
      <main id="main-content">
        <Hero />
        <About />
        <HackathonFormat />
        <HackathonGuidelines />

        <ScrollMarquee />

        <Prizes />
        <Timeline />

        <div className="bg-on-black">
          <Sponsors />
          <ScrollMarquee />
          <OrganizingTeam />
          <FaqList />
        </div>

        <ScrollMarquee />
      </main>
      <AsciiLogger />
    </>
  );
}
