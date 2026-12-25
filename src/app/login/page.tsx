import type { Metadata } from 'next';
import { AuthClient } from '@/components/pages/auth-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Sign In',
  description:
    'Sign in to your Amdavad Hacks 2027 account to open your hackathon countdown, registration checklist, E-Ticket, and project hub.',
  path: '/login',
  noIndex: true,
});

export default function LoginPage() {
  return <AuthClient initialMode="login" />;
}
