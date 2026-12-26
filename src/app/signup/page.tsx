import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { AuthClient } from '@/components/pages/auth-client';
import { createPageMetadata } from '@/config/seo';
import { readPublicFirebaseWebConfig } from '@/lib/firebase-config';
import { USER_COOKIE_NAME } from '@/lib/leader-auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = createPageMetadata({
  title: 'Create Free Account',
  description:
    'Sign up free for Amdavad Hacks 2027 to receive official email updates and track your registration, payment, E-Ticket, and project submission.',
  path: '/signup',
  noIndex: true,
});

export default async function SignupPage() {
  const cookieStore = await cookies();
  const hasSessionCookie = Boolean(cookieStore.get(USER_COOKIE_NAME)?.value);
  const initialFirebaseWebConfig = readPublicFirebaseWebConfig();
  return (
    <AuthClient
      initialMode="signup"
      hasSessionCookie={hasSessionCookie}
      initialFirebaseWebConfig={initialFirebaseWebConfig}
    />
  );
}
