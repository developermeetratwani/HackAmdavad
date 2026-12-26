import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { AuthClient } from '@/components/pages/auth-client';
import { createPageMetadata } from '@/config/seo';
import { readPublicFirebaseWebConfig } from '@/lib/firebase-config';
import { USER_COOKIE_NAME } from '@/lib/leader-auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = createPageMetadata({
  title: 'Sign In',
  description:
    'Sign in to your Amdavad Hacks 2027 account to open your hackathon countdown, registration checklist, E-Ticket, and project hub.',
  path: '/login',
  noIndex: true,
});

export default async function LoginPage() {
  const cookieStore = await cookies();
  const hasSessionCookie = Boolean(cookieStore.get(USER_COOKIE_NAME)?.value);
  const initialFirebaseWebConfig = readPublicFirebaseWebConfig();
  return (
    <AuthClient
      initialMode="login"
      hasSessionCookie={hasSessionCookie}
      initialFirebaseWebConfig={initialFirebaseWebConfig}
    />
  );
}
