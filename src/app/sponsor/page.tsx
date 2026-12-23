import type { Metadata } from 'next';
import { SponsorClient } from '@/components/pages/sponsor-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildSponsorCatalogNode, buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Sponsors & Partnership Tiers';
const pageDescription =
  'Partner with Amdavad Hacks 2027, a student hackathon in Ahmedabad, Gujarat. Explore Title, Platinum, Gold, Silver, Tech, Merch & Community tiers.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/sponsor',
  keywords: [
    'sponsor Amdavad Hacks 2027',
    'hackathon sponsorship India',
    'college hackathon sponsor Gujarat',
    'Ahmedabad tech event sponsorship',
  ],
});

export default function SponsorPage() {
  return (
    <>
      <JsonLd
        data={buildSubpageJsonLd({
          path: '/sponsor',
          title: pageTitle,
          description: pageDescription,
          breadcrumbName: 'Become a Sponsor',
          pageType: 'ContactPage',
          extraNodes: [buildSponsorCatalogNode()],
        })}
      />
      <SponsorClient />
    </>
  );
}
