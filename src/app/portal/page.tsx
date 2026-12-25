import type { Metadata } from 'next';
import { PortalClient } from '@/components/pages/portal-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Hacker Portal',
  description:
    'Personal Amdavad Hacks 2027 portal showing your live hackathon countdown, registration checklist, payment status, E-Ticket, and project hub.',
  path: '/portal',
  noIndex: true,
});

export default function PortalPage() {
  return <PortalClient />;
}
