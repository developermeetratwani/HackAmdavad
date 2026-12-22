import type { Metadata } from 'next';
import { VolunteerDashboardClient } from '@/components/pages/volunteer-dashboard-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Volunteer Dashboard',
  description:
    'Dedicated Volunteer & Campus Ambassador dashboard for Amdavad Hacks 2027 — check approval status, download your personalized QR code, and track attributed teams live.',
  path: '/volunteer/dashboard',
  noIndex: true,
});

export default function VolunteerDashboardPage() {
  return <VolunteerDashboardClient />;
}
