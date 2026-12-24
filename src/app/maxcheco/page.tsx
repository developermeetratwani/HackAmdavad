import type { Metadata } from 'next';
import { AdminClient } from '@/components/pages/admin-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Organizer Admin & Keys Console',
  description:
    'Manage teams, check-ins, Razorpay orders & refunds, and email ticket settings for Amdavad Hacks 2027.',
  path: '/maxcheco',
  noIndex: true,
});

export default function AdminPage() {
  return <AdminClient />;
}
