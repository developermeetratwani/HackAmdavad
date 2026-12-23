import type { Metadata } from 'next';
import { BrochureClient } from '@/components/pages/brochure-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildBrochureCatalogNode, buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Event & Sponsorship Brochures';
const pageDescription =
  'Download official Amdavad Hacks 2027 PDF brochures: hybrid coding competition format, 8 tracks, judging rubric & sponsorship tiers in Ahmedabad.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/brochure',
  keywords: [
    'Amdavad Hacks 2027 brochure',
    'Coding Competition India PDF',
    'hackathon sponsorship deck Ahmedabad',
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
          extraNodes: [buildBrochureCatalogNode()],
        })}
      />
      <BrochureClient />
    </>
  );
}
