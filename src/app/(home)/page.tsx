import React from 'react';

import About from '@/components/about/about';
import AsciiLogger from '@/components/ASCII/ASCIIlog';
import { FaqList } from '@/components/faq/faq-list';
import HackathonFormat from '@/components/format/hackathon-format';
import HackathonGuidelines from '@/components/guidelines/hackathon-guidelines';
import Hero from '@/components/hero/hero';
import Prizes from '@/components/prizes/prizes';
import { JsonLd } from '@/components/seo/JsonLd';
import { Sponsors } from '@/components/sponsors/sponsors';
import OrganizingTeam from '@/components/team/team';
import { Timeline } from '@/components/timeline/timeline';
import Tracks from '@/components/tracks/tracks';
import ScrollMarquee from '@/components/ui/marquee';
import { buildHomeJsonLd } from '@/lib/schema';

export default function Home() {
  return (
    <>
      <JsonLd data={buildHomeJsonLd()} />
      <main id="main-content">
        <Hero />
        <About />
        <HackathonFormat />
        <HackathonGuidelines />

        <div className="bg-on-black">
          <Tracks />
        </div>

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
