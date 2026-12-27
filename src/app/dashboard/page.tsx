import type { Metadata } from 'next';
import Script from 'next/script';
import { DashboardClient } from '@/components/pages/dashboard-client';
import { createPageMetadata } from '@/config/seo';
import { getDirectOAuthStatus } from '@/lib/direct-oauth';
import { readPublicFirebaseWebConfig } from '@/lib/firebase-config';

export const metadata: Metadata = createPageMetadata({
  title: 'Team Leader Dashboard',
  description:
    'Manage your Amdavad Hacks 2027 team roster, WhatsApp invite link, Razorpay seats, and E-Tickets.',
  path: '/dashboard',
  noIndex: true,
});

export const dynamic = 'force-dynamic';

export default async function DashboardPage(props: {
  searchParams: Promise<{ team?: string; key?: string }>;
}) {
  const sp = await props.searchParams;
  const directOAuthProviders = getDirectOAuthStatus();
  const initialFirebaseWebConfig =
    directOAuthProviders.google && directOAuthProviders.github
      ? null
      : readPublicFirebaseWebConfig();
  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
      />
      <DashboardClient
        initialTeamCode={sp.team || ''}
        initialKey={sp.key || ''}
        initialFirebaseWebConfig={initialFirebaseWebConfig}
        directOAuthProviders={directOAuthProviders}
      />
    </>
  );
}
