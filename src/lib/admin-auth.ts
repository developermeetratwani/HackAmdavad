import { Db } from 'mongodb';
import { NextRequest } from 'next/server';
import {
  createSignedSessionToken,
  verifySignedSessionToken,
} from '@/lib/crypto-utils';
import { getSigningSecret } from '@/lib/settings';

export const ADMIN_COOKIE_NAME = 'ah27_admin_session';

export async function createAdminSessionCookie(db: Db): Promise<string> {
  const secret = await getSigningSecret(db);
  return createSignedSessionToken(
    secret,
    { role: 'admin', scope: 'amdavad_hacks_2027' },
    60 * 60 * 12
  );
}

export async function isAdminAuthenticated(
  req: NextRequest,
  db: Db
): Promise<boolean> {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;
  const secret = await getSigningSecret(db);
  const payload = await verifySignedSessionToken<{ role?: string }>(
    secret,
    token
  );
  return payload?.role === 'admin';
}
