import type { Metadata } from 'next';
import { BrochureClient } from '@/components/pages/brochure-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Event & Sponsorship Brochures';
const pageDescription =
  'Access the Amdavad Hacks 2027 event brochure and sponsorship brochure covering hybrid hackathon format, 8 innovation tracks, and partnership tiers in Ahmedabad, Gujarat.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/brochure',
  keywords: [
    'Amdavad Hacks brochure',
    'hackathon sponsorship deck Ahmedabad',
    'Amdavad Hacks 2027 PDF',
  ],
});

export default function BrochurePage() {
  return (
    <>
      <JsonLd
        data={buildSubpageJsonLd({
          path: '/brochure',
          title: pageTitle,
          description: pageDescription,
          breadcrumbName: 'Brochures',
          pageType: 'CollectionPage',
        })}
      />
      <BrochureClient />
    </>
  );
}
