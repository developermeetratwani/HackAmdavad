import type { Metadata } from 'next';
import Script from 'next/script';
import { CheckoutClient } from '@/components/pages/checkout-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Razorpay Checkout',
  description:
    'Complete a secure Razorpay Standard Web Checkout payment for Amdavad Hacks 2027.',
  path: '/checkout',
  noIndex: true,
});

export default function CheckoutPage() {
  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
      />
      <CheckoutClient />
    </>
  );
}
