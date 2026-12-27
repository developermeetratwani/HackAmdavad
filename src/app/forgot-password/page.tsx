import type { Metadata } from 'next';
import { AuthClient } from '@/components/pages/auth-client';
import { createPageMetadata } from '@/config/seo';
import { readPublicFirebaseWebConfig } from '@/lib/firebase-config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = createPageMetadata({
  title: 'Forgot Password',
  description:
    'Reset your Amdavad Hacks 2027 account password securely using a 6-digit email OTP from team@amdavadhacks.com.',
  path: '/forgot-password',
  noIndex: true,
});

export default async function ForgotPasswordPage(props: {
  searchParams: Promise<{ email?: string }>;
}) {
  const sp = await props.searchParams;
  const initialEmail =
    typeof sp.email === 'string' ? sp.email.trim().slice(0, 180) : '';
  const initialFirebaseWebConfig = readPublicFirebaseWebConfig();
  return (
    <AuthClient
      initialMode="reset"
      initialEmail={initialEmail}
      hasSessionCookie={false}
      initialFirebaseWebConfig={initialFirebaseWebConfig}
    />
  );
}
