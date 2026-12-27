import { Db } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { SITE_URL } from '@/config/seo';
import {
  constantTimeEqual,
  createSignedSessionToken,
  generateSecureToken,
  hashPasskeyPbkdf2,
  verifySignedSessionToken,
} from '@/lib/crypto-utils';
import { syncDocumentToFirestore } from '@/lib/firebase-sync';
import {
  clearLeaderAndCheckoutCookies,
  isHttpsRequest,
  issueUserAuthCookies,
} from '@/lib/leader-auth';
import { getSigningSecret } from '@/lib/settings';
import type { DirectOAuthStatus } from '@/lib/oauth-shared';
import type { TeamDoc, UserAccountDoc } from '@/types/registration';

export { mapOAuthErrorCode, type DirectOAuthStatus } from '@/lib/oauth-shared';

export const OAUTH_TX_COOKIE_NAME = 'ah27_oauth_tx';
export const OAUTH_TX_TTL_SEC = 600; // 10 minutes
export const OAUTH_COOKIE_PATH = '/api/auth/oauth';

export type DirectOAuthProvider = 'google' | 'github';
export type DirectOAuthIntent = 'user' | 'volunteer';

export interface OAuthTransactionPayload extends Record<string, unknown> {
  provider: DirectOAuthProvider;
  intent: DirectOAuthIntent;
  state: string;
  nonce: string;
  codeVerifier: string;
  next: string;
}

const GOOGLE_OIDC_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ALLOWED_NEXT_PREFIXES = [
  '/portal',
  '/dashboard',
  '/volunteer/dashboard',
  '/volunteer',
  '/register',
  '/join',
];

interface CachedGoogleJwks {
  keys: Array<JsonWebKey & { kid?: string }>;
  expiresAtMs: number;
}

let cachedGoogleJwks: CachedGoogleJwks | null = null;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(segment))) as T;
}

export function isDirectGoogleOAuthEnabled(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim() &&
    process.env.ENABLE_DIRECT_GOOGLE_OAUTH === 'true'
  );
}

export function isDirectGithubOAuthEnabled(): boolean {
  return Boolean(
    process.env.GITHUB_CLIENT_ID?.trim() &&
    process.env.GITHUB_CLIENT_SECRET?.trim() &&
    process.env.ENABLE_DIRECT_GITHUB_OAUTH === 'true'
  );
}

export function getDirectOAuthStatus(): DirectOAuthStatus {
  return {
    google: isDirectGoogleOAuthEnabled(),
    github: isDirectGithubOAuthEnabled(),
  };
}

export function resolveCanonicalOrigin(req: NextRequest): string {
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (
    process.env.NODE_ENV === 'production' ||
    envSiteUrl?.startsWith('https://')
  ) {
    return (envSiteUrl || SITE_URL).replace(/\/+$/, '');
  }
  const reqOrigin = req.nextUrl.origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(reqOrigin)) {
    return reqOrigin;
  }
  return SITE_URL;
}

export function sanitizeInternalNext(
  raw: string | null | undefined,
  fallback: string
): string {
  const trimmed = (raw || '').trim();
  if (
    !trimmed ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\r\n\t]/.test(trimmed)
  ) {
    return fallback;
  }
  const pathOnly = trimmed.split('?')[0].split('#')[0];
  if (
    ALLOWED_NEXT_PREFIXES.some(
      (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)
    )
  ) {
    return pathOnly;
  }
  return fallback;
}

export async function createPkcePair(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
}> {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const codeVerifier = bytesToBase64Url(randomBytes);
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(codeVerifier)
  );
  return {
    codeVerifier,
    codeChallenge: bytesToBase64Url(new Uint8Array(digest)),
  };
}

export async function setOAuthTxCookie(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  payload: OAuthTransactionPayload
): Promise<void> {
  const secret = await getSigningSecret(db);
  const token = await createSignedSessionToken(
    secret,
    payload,
    OAUTH_TX_TTL_SEC
  );
  res.cookies.set(OAUTH_TX_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: OAUTH_COOKIE_PATH,
    maxAge: OAUTH_TX_TTL_SEC,
  });
}

export async function readOAuthTxCookie(
  req: NextRequest,
  db: Db,
  expectedProvider: DirectOAuthProvider
): Promise<OAuthTransactionPayload | null> {
  const token = req.cookies.get(OAUTH_TX_COOKIE_NAME)?.value;
  if (!token) return null;
  const secret = await getSigningSecret(db);
  const payload = await verifySignedSessionToken<OAuthTransactionPayload>(
    secret,
    token
  );
  if (
    !payload ||
    payload.provider !== expectedProvider ||
    typeof payload.state !== 'string' ||
    typeof payload.codeVerifier !== 'string' ||
    typeof payload.nonce !== 'string'
  ) {
    return null;
  }
  return payload;
}

export function clearOAuthTxCookie(req: NextRequest, res: NextResponse): void {
  res.cookies.set(OAUTH_TX_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: OAUTH_COOKIE_PATH,
    maxAge: 0,
  });
}

export function validateOAuthState(
  storedState: string,
  returnedState: string | null
): boolean {
  if (!storedState || !returnedState) return false;
  return constantTimeEqual(storedState, returnedState);
}

export function buildOAuthErrorRedirect(
  req: NextRequest,
  params: {
    intent: DirectOAuthIntent;
    errorCode: string;
    next?: string | null;
  }
): NextResponse {
  const origin = resolveCanonicalOrigin(req);
  const targetPath =
    params.intent === 'volunteer'
      ? params.errorCode === 'volunteer_not_found'
        ? '/volunteer?tab=signup'
        : '/volunteer?tab=login'
      : params.next === '/dashboard'
        ? '/dashboard'
        : '/login';
  const url = new URL(targetPath, origin);
  url.searchParams.set('oauth_error', params.errorCode);
  const res = NextResponse.redirect(url, { status: 302 });
  clearOAuthTxCookie(req, res);
  return res;
}

async function getGoogleOidcJwks(
  forceRefresh = false
): Promise<Array<JsonWebKey & { kid?: string }>> {
  if (
    !forceRefresh &&
    cachedGoogleJwks &&
    cachedGoogleJwks.expiresAtMs > Date.now() + 30_000
  ) {
    return cachedGoogleJwks.keys;
  }
  const res = await fetch(GOOGLE_OIDC_JWKS_URL, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Google OIDC JWKS fetch failed (HTTP ${res.status}).`);
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.min(86400, Number(maxAgeMatch[1])) : 3600;
  const data = (await res.json()) as {
    keys?: Array<JsonWebKey & { kid?: string }>;
  };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedGoogleJwks = { keys, expiresAtMs: Date.now() + ttlSec * 1000 };
  return keys;
}

export async function verifyGoogleIdTokenOidc(
  idToken: string,
  params: { clientId: string; expectedNonce: string }
): Promise<
  { ok: true; email: string; name: string } | { ok: false; errorCode: string }
> {
  const parts = idToken.split('.');
  if (parts.length !== 3) return { ok: false, errorCode: 'exchange_failed' };

  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    exp?: number;
    iat?: number;
    nonce?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  try {
    header = decodeBase64UrlJson(parts[0]);
    payload = decodeBase64UrlJson(parts[1]);
  } catch {
    return { ok: false, errorCode: 'exchange_failed' };
  }

  if (header.alg !== 'RS256' || !header.kid) {
    return { ok: false, errorCode: 'exchange_failed' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const validIssuer =
    payload.iss === 'https://accounts.google.com' ||
    payload.iss === 'accounts.google.com';
  if (
    !validIssuer ||
    payload.aud !== params.clientId ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300 ||
    typeof payload.nonce !== 'string' ||
    !constantTimeEqual(payload.nonce, params.expectedNonce)
  ) {
    return { ok: false, errorCode: 'invalid_state' };
  }

  let keys = await getGoogleOidcJwks(false);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keys = await getGoogleOidcJwks(true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) {
    return { ok: false, errorCode: 'exchange_failed' };
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const signedBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const sigBytes = base64UrlToBytes(parts[2]);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    sigBytes.buffer as ArrayBuffer,
    signedBytes
  );
  if (!valid) {
    return { ok: false, errorCode: 'exchange_failed' };
  }

  const email = (payload.email || '').trim().toLowerCase();
  if (!email || payload.email_verified !== true) {
    return { ok: false, errorCode: 'email_unverified' };
  }

  const name = (payload.name || email.split('@')[0] || 'Hacker')
    .trim()
    .slice(0, 120);
  return { ok: true, email, name };
}

export async function finalizeDirectOAuthUserLogin(params: {
  req: NextRequest;
  res: NextResponse;
  db: Db;
  provider: DirectOAuthProvider;
  email: string;
  name: string;
}): Promise<{ redirectTo: string }> {
  const { req, res, db, provider, email, name } = params;
  const now = new Date();
  const interestCollection =
    process.env.MONGODB_COLLECTION || 'early_bird_interest';

  const [existing, existingLead, matchingTeam] = await Promise.all([
    db.collection<UserAccountDoc>('users').findOne({ email }),
    db.collection(interestCollection).findOne({ email }),
    db
      .collection<TeamDoc>('teams')
      .findOne({ 'leader.email': email, status: 'confirmed' }),
  ]);

  const resolvedName = existing?.name || name;
  const writes: Promise<unknown>[] = [];

  if (!existing) {
    const randomPasswordHash = await hashPasskeyPbkdf2(generateSecureToken(24));
    writes.push(
      db.collection<UserAccountDoc>('users').insertOne({
        email,
        name: resolvedName,
        phone: '',
        organization: '',
        profileType: 'college',
        passwordHash: randomPasswordHash,
        emailVerified: true,
        event: 'Amdavad Hacks 2027',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      })
    );
  } else {
    writes.push(
      db.collection<UserAccountDoc>('users').updateOne(
        { email },
        {
          $set: {
            emailVerified: true,
            lastLoginAt: now,
            updatedAt: now,
            ...(!existing.name ? { name: resolvedName } : {}),
          },
        }
      )
    );
  }

  if (!existingLead) {
    writes.push(
      db.collection(interestCollection).insertOne({
        name: resolvedName,
        email,
        profileType: existing?.profileType || 'college',
        organization: existing?.organization || 'Not specified',
        professionRole: '',
        event: 'Amdavad Hacks 2027',
        source: `${provider}_signup`,
        status: 'new',
        createdAt: now,
      })
    );
  }

  const syncPromise = syncDocumentToFirestore(
    'users',
    email.replace(/[^a-z0-9._-]/g, '_'),
    {
      email,
      name: resolvedName,
      emailVerified: true,
      authProvider: provider,
      event: 'Amdavad Hacks 2027',
      updatedAt: now,
    }
  );

  const leaderTeamCode = matchingTeam?.teamCode || null;
  clearLeaderAndCheckoutCookies(req, res);
  await Promise.all([
    Promise.all(writes),
    issueUserAuthCookies(req, res, db, { email, leaderTeamCode }),
    Promise.allSettled([syncPromise]),
  ]);

  return { redirectTo: leaderTeamCode ? '/dashboard' : '/portal' };
}
