import type { Metadata } from 'next';
import { SponsorClient } from '@/components/pages/sponsor-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildSponsorCatalogNode, buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Sponsor & Partner With Amdavad Hacks 2027';
const pageDescription =
  'Sponsor Amdavad Hacks 2027 in Ahmedabad, Gujarat. Open Title, Platinum, Gold, Silver, Tech, Refreshment, Merch, and Community partner tiers.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/sponsor',
  keywords: [
    'sponsor Amdavad Hacks',
    'hackathon sponsorship India',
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
