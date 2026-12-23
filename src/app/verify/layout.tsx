import type { Metadata } from 'next';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'QR Ticket Verification',
  description:
    'Verify signed Amdavad Hacks 2027 participant QR check-in passes.',
  path: '/verify',
  noIndex: true,
});

export default function VerifyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
