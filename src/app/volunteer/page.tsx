import type { Metadata } from 'next';
import { VolunteerClient } from '@/components/pages/volunteer-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildSubpageJsonLd, buildVolunteerProgramNode } from '@/lib/schema';

const pageTitle = 'Volunteer & Campus Ambassador Program';
const pageDescription =
  'Join the Amdavad Hacks 2027 Volunteer & Campus Ambassador crew in Ahmedabad, Gujarat. Apply for Operations, Tech Support, Registration Desk, or Media roles and get an instant /r/CODE affiliate link.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/volunteer',
  keywords: [
    'Amdavad Hacks volunteer',
    'Amdavad Hacks campus ambassador',
    'Ahmedabad hackathon volunteer program',
    'Amdavad Hacks coupon code',
  ],
});

export default async function VolunteerPage(props: {
  searchParams: Promise<{ code?: string; tab?: string }>;
}) {
  const sp = await props.searchParams;
  const initialTab = sp.tab === 'login' ? 'login' : 'signup';

  return (
    <>
      <JsonLd
        data={buildSubpageJsonLd({
          path: '/volunteer',
          title: pageTitle,
          description: pageDescription,
          breadcrumbName: 'Volunteer & Campus Ambassadors',
          pageType: 'WebPage',
          extraNodes: [buildVolunteerProgramNode()],
        })}
      />
      <VolunteerClient initialCode={sp.code || ''} initialTab={initialTab} />
    </>
  );
}
