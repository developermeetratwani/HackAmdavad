import type { Metadata } from 'next';
import { JoinLookupClient } from '@/components/pages/join-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Join a Hackathon Team',
  description:
    'Join an existing Amdavad Hacks 2027 team using your Team Code or WhatsApp invite link.',
  path: '/join',
});

export default function JoinPage() {
  return <JoinLookupClient />;
}
