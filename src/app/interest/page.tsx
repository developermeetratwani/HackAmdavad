import type { Metadata } from 'next';
import { InterestClient } from '@/components/pages/interest-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Early Bird Updates & Interest';
const pageDescription =
  'Get early-bird updates for Amdavad Hacks 2027 — a student & engineering hackathon in Ahmedabad, Gujarat open to builders across India.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/interest',
  keywords: [
    'Student Hackathon 2027',
    'Engineering Student Hackathon',
    'Gujarat Hackathon early bird',
    'Amdavad Hacks 2027 updates',
  ],
});

export default function ShowInterestPage() {
  return (
    <>
      <JsonLd
        data={buildSubpageJsonLd({
          path: '/interest',
          title: pageTitle,
          description: pageDescription,
          breadcrumbName: 'Show Interest',
          pageType: 'ContactPage',
        })}
      />
      <InterestClient />
    </>
  );
}
