import type { Metadata } from 'next';
import { AuthClient } from '@/components/pages/auth-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Create Free Account',
  description:
    'Sign up free for Amdavad Hacks 2027 to receive official email updates and track your registration, payment, E-Ticket, and project submission.',
  path: '/signup',
  noIndex: true,
});

export default function SignupPage() {
  return <AuthClient initialMode="signup" />;
}
