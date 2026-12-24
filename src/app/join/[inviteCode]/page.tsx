import type { Metadata } from 'next';
import Script from 'next/script';
import { JoinTeamClient } from '@/components/pages/join-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Accept Team Invitation',
  description:
    'Claim your seat or complete your ₹99 ticket payment to join your team for Amdavad Hacks 2027.',
  path: '/join',
  noIndex: true,
});

export default async function JoinInvitePage(props: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await props.params;
  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
      />
      <JoinTeamClient inviteCode={decodeURIComponent(inviteCode)} />
    </>
  );
}
