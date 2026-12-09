import type { Metadata } from 'next';
import { InterestClient } from '@/components/pages/interest-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Show Your Interest — Early Bird Registration';
const pageDescription =
  'Register early-bird interest for Amdavad Hacks 2027, Ahmedabad’s student-led hybrid hackathon (Online Qualifier & Onsite Grand Finale in Gujarat). Open to college students, school students, and professionals.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/interest',
  keywords: [
    'Amdavad Hacks 2027 registration',
    'register Ahmedabad hackathon',
    'Gujarat hackathon early bird',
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
