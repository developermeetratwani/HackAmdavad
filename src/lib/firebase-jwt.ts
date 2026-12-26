const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

interface CachedJwks {
  keys: Array<JsonWebKey & { kid?: string }>;
  expiresAtMs: number;
}

let cachedJwks: CachedJwks | null = null;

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
  const bytes = base64UrlToBytes(segment);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

async function getGoogleJwks(): Promise<Array<JsonWebKey & { kid?: string }>> {
  if (cachedJwks && cachedJwks.expiresAtMs > Date.now() + 30_000) {
    return cachedJwks.keys;
  }

  const res = await fetch(GOOGLE_JWKS_URL, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Failed to fetch Google JWKS (HTTP ${res.status}).`);
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.min(86400, Number(maxAgeMatch[1])) : 3600;

  const data = (await res.json()) as {
    keys?: Array<JsonWebKey & { kid?: string }>;
  };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedJwks = { keys, expiresAtMs: Date.now() + ttlSec * 1000 };
  return keys;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  emailVerified: boolean;
  provider?: string;
  githubNumericId?: string;
}

export interface VerifyFirebaseTokenOptions {
  providerLabel?: string;
  expectedProvider?: 'google.com' | 'github.com';
  /**
   * Only set true when the calling route performs authoritative upstream
   * verification against the provider API bound to `githubNumericId`.
   */
  allowUnverifiedEmailForGithubCheck?: boolean;
}

export async function verifyFirebaseIdToken(
  idToken: string,
  options?: VerifyFirebaseTokenOptions
): Promise<
  { ok: true; user: VerifiedFirebaseUser } | { ok: false; error: string }
> {
  const label = options?.providerLabel || 'OAuth';
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    '';
  if (!projectId) {
    return {
      ok: false,
      error: 'Firebase project ID is not configured on the server.',
    };
  }

  const parts = idToken.split('.');
  if (parts.length !== 3) {
    return { ok: false, error: `Malformed ${label} ID token.` };
  }

  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
    firebase?: {
      sign_in_provider?: string;
      identities?: Record<string, unknown>;
    };
  };
  try {
    header = decodeBase64UrlJson(parts[0]);
    payload = decodeBase64UrlJson(parts[1]);
  } catch {
    return { ok: false, error: `Unable to parse ${label} ID token.` };
  }

  if (header.alg !== 'RS256' || !header.kid) {
    return { ok: false, error: 'Unsupported token signing algorithm.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    payload.aud !== projectId ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300
  ) {
    return {
      ok: false,
      error: `${label} sign-in token is expired or invalid.`,
    };
  }

  const signInProvider = payload.firebase?.sign_in_provider;
  if (
    options?.expectedProvider &&
    signInProvider &&
    signInProvider !== options.expectedProvider
  ) {
    return {
      ok: false,
      error: `Invalid sign-in provider for ${label} login.`,
    };
  }

  const keys = await getGoogleJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    return { ok: false, error: 'Unknown Firebase token signing key.' };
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
    return { ok: false, error: `Invalid ${label} ID token signature.` };
  }

  const email = (payload.email || '').trim().toLowerCase();
  const emailVerified = payload.email_verified === true;
  const githubIdentities = payload.firebase?.identities?.['github.com'];
  const githubNumericId =
    Array.isArray(githubIdentities) && githubIdentities.length > 0
      ? String(githubIdentities[0]).trim()
      : undefined;

  const allowGithubProviderCheck =
    Boolean(options?.allowUnverifiedEmailForGithubCheck) &&
    signInProvider === 'github.com';

  if (!allowGithubProviderCheck && (!email || !emailVerified)) {
    return {
      ok: false,
      error: `Your ${label} account must have a verified email address.`,
    };
  }

  return {
    ok: true,
    user: {
      uid: payload.sub,
      email,
      name: (payload.name || email.split('@')[0] || 'Hacker')
        .trim()
        .slice(0, 120),
      emailVerified,
      provider: signInProvider,
      githubNumericId,
    },
  };
}
