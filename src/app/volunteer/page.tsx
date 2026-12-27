import type { Metadata } from 'next';
import { VolunteerClient } from '@/components/pages/volunteer-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { getDirectOAuthStatus } from '@/lib/direct-oauth';
import { readPublicFirebaseWebConfig } from '@/lib/firebase-config';
import { buildSubpageJsonLd, buildVolunteerProgramNode } from '@/lib/schema';

const pageTitle = 'Volunteer & Campus Ambassador Program';
const pageDescription =
  'Join the Amdavad Hacks 2027 volunteer crew or represent this college hackathon on your campus across Gujarat & India with a personal /r/CODE link.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/volunteer',
  keywords: [
    'Amdavad Hacks 2027 volunteer',
    'college hackathon campus ambassador India',
    'Ahmedabad hackathon volunteer program',
    'Gujarat student tech community',
  ],
});

export const dynamic = 'force-dynamic';

export default async function VolunteerPage(props: {
  searchParams: Promise<{ code?: string; tab?: string }>;
}) {
  const sp = await props.searchParams;
  const initialTab = sp.tab === 'login' ? 'login' : 'signup';
  const directOAuthProviders = getDirectOAuthStatus();
  const initialFirebaseWebConfig = directOAuthProviders.google
    ? null
    : readPublicFirebaseWebConfig();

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
      <VolunteerClient
        initialCode={sp.code || ''}
        initialTab={initialTab}
        initialFirebaseWebConfig={initialFirebaseWebConfig}
        directOAuthProviders={directOAuthProviders}
      />
    </>
  );
}
