import type { Metadata } from 'next';
import { JoinLookupClient } from '@/components/pages/join-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Join a Hackathon Team';
const pageDescription =
  'Accept your Amdavad Hacks 2027 squad invitation with a team code or WhatsApp link to join your college hackathon team and claim your QR pass.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/join',
  keywords: [
    'join Amdavad Hacks team',
    'College Hackathon India team invite',
    'Ahmedabad Hackathon 2027 join',
  ],
});

export default function JoinPage() {
  return (
    <>
      <JsonLd
        data={buildSubpageJsonLd({
          path: '/join',
          title: pageTitle,
          description: pageDescription,
          breadcrumbName: 'Join Team',
        })}
      />
      <JoinLookupClient />
    </>
  );
}
