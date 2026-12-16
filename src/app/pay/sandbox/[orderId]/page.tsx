import type { Metadata } from 'next';
import { SandboxPayClient } from '@/components/pages/sandbox-pay-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'PhonePe Sandbox Checkout',
  description:
    'Simulated PhonePe payment checkout for testing Amdavad Hacks 2027 registrations.',
  path: '/pay/sandbox',
  noIndex: true,
});

export default async function SandboxPayPage(props: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await props.params;
  return <SandboxPayClient orderId={orderId} />;
}
