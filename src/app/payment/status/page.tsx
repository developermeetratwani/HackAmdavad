import type { Metadata } from 'next';
import { PaymentStatusClient } from '@/components/pages/payment-status-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Payment & Ticket Verification',
  description:
    'Verify your Razorpay payment status and download your Amdavad Hacks 2027 ticket.',
  path: '/payment/status',
  noIndex: true,
});

export default async function PaymentStatusPage(props: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const sp = await props.searchParams;
  return <PaymentStatusClient orderId={sp.orderId || ''} />;
}
