import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthClient } from '@/components/pages/auth-client';
import { createPageMetadata } from '@/config/seo';
import { verifyJwtHs256 } from '@/lib/crypto-utils';
import { getDirectOAuthStatus } from '@/lib/direct-oauth';
import { readPublicFirebaseWebConfig } from '@/lib/firebase-config';
import {
  ACCESS_JWT_COOKIE_NAME,
  hasAnyUserAuthCookie,
  REFRESH_TOKEN_COOKIE_NAME,
  USER_COOKIE_NAME,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getSigningSecret } from '@/lib/settings';
import type { TeamDoc } from '@/types/registration';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = createPageMetadata({
  title: 'Create Free Account',
  description:
    'Sign up free for Amdavad Hacks 2027 to receive official email updates and track your registration, payment, E-Ticket, and project submission.',
  path: '/signup',
  noIndex: true,
});

async function resolveSignedInRedirect(): Promise<string | null> {
  const cookieStore = await cookies();
  if (!hasAnyUserAuthCookie(cookieStore) || !process.env.MONGODB_URI) {
    return null;
  }
  const accessJwt = cookieStore.get(ACCESS_JWT_COOKIE_NAME)?.value;
  const hasRefresh = Boolean(cookieStore.get(REFRESH_TOKEN_COOKIE_NAME)?.value);
  const hasLegacy = Boolean(cookieStore.get(USER_COOKIE_NAME)?.value);
  try {
    return await withMongoDb(getDatabaseName(), async (db) => {
      if (accessJwt) {
        const secret = await getSigningSecret(db);
        const claims = await verifyJwtHs256(secret, accessJwt);
        if (
          claims?.role === 'participant_user' &&
          typeof claims.sub === 'string'
        ) {
          if (claims.teamCode) return '/dashboard';
          const confirmed = await db
            .collection<TeamDoc>('teams')
            .findOne(
              { 'leader.email': claims.sub, status: 'confirmed' },
              { projection: { teamCode: 1 } }
            );
          return confirmed?.teamCode ? '/dashboard' : '/portal';
        }
      }
      if (hasRefresh || hasLegacy) return '/portal';
      return null;
    });
  } catch {
    return null;
  }
}

export default async function SignupPage() {
  const redirectTo = await resolveSignedInRedirect();
  if (redirectTo) {
    redirect(redirectTo);
  }
  const directOAuthProviders = getDirectOAuthStatus();
  const initialFirebaseWebConfig =
    directOAuthProviders.google && directOAuthProviders.github
      ? null
      : readPublicFirebaseWebConfig();
  return (
    <AuthClient
      initialMode="signup"
      hasSessionCookie={false}
      initialFirebaseWebConfig={initialFirebaseWebConfig}
      directOAuthProviders={directOAuthProviders}
    />
  );
}
