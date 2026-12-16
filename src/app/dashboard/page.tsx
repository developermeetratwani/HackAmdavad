import type { Metadata } from 'next';
import { DashboardClient } from '@/components/pages/dashboard-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Team Leader Dashboard',
  description:
    'Manage your Amdavad Hacks 2027 team roster, WhatsApp invite link, PhonePe seats, and E-Tickets.',
  path: '/dashboard',
  noIndex: true,
});

export default async function DashboardPage(props: {
  searchParams: Promise<{ team?: string; key?: string }>;
}) {
  const sp = await props.searchParams;
  return (
    <DashboardClient
      initialTeamCode={sp.team || ''}
      initialKey={sp.key || ''}
    />
  );
}
