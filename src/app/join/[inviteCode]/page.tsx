import type { Metadata } from 'next';
import { JoinTeamClient } from '@/components/pages/join-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Accept Team Invitation',
  description:
    'Claim your seat or complete your ₹150 ticket payment to join your team for Amdavad Hacks 2027.',
  path: '/join',
  noIndex: true,
});

export default async function JoinInvitePage(props: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await props.params;
  return <JoinTeamClient inviteCode={decodeURIComponent(inviteCode)} />;
}
