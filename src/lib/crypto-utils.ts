const encoder = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(input: string): Uint8Array {
  const binary = atob(input);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((input.length + 3) % 4);
  return fromBase64(padded);
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(new Uint8Array(digest));
}

export async function hmacSha256Hex(
  secret: string,
  message: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toHex(new Uint8Array(sig));
}

export function constantTimeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

export function generateRandomCode(
  length: number,
  alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function generateSecureToken(byteLength = 18): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function generateTeamCode(): string {
  return `AH27-${generateRandomCode(5)}`;
}

export function generateTicketId(): string {
  return `AH27-TKT-${generateRandomCode(6)}`;
}

export function generateMerchantOrderId(prefix = 'AH27PAY'): string {
  const timePart = Date.now().toString(36).toUpperCase();
  const randPart = generateRandomCode(12);
  // Keep <= 35 chars so it stays well within Razorpay's 40-char receipt limit
  return `${prefix}_${timePart}_${randPart}`.slice(0, 35);
}

export async function hashPasskeyPbkdf2(passkey: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passkey),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2$100000$${toBase64(salt)}$${toBase64(new Uint8Array(derived))}`;
}

export async function verifyPasskeyHash(
  passkey: string,
  storedHash: string
): Promise<boolean> {
  if (storedHash.startsWith('pbkdf2$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number(parts[1]);
    if (
      !Number.isFinite(iterations) ||
      iterations < 10_000 ||
      iterations > 1_000_000
    ) {
      return false;
    }
    const salt = fromBase64(parts[2]);
    const saltBuffer = new Uint8Array(salt).buffer;
    const expectedB64 = parts[3];
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(passkey),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBuffer,
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return constantTimeEqual(toBase64(new Uint8Array(derived)), expectedB64);
  }

  // Backward compatibility if a legacy sha256 hash was stored
  const legacyHash = await sha256Hex(`amdavad-admin:${passkey}`);
  return constantTimeEqual(legacyHash, storedHash);
}

async function deriveAesKey(masterSecret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`ah27-aes-gcm:${masterSecret}`)
  );
  return crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptSecret(
  plaintext: string,
  masterSecret: string
): Promise<string> {
  if (!plaintext) return '';
  if (plaintext.startsWith('enc:v1:')) return plaintext;
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const key = await deriveAesKey(masterSecret);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plaintext)
  );
  return `enc:v1:${toBase64(iv)}:${toBase64(new Uint8Array(encrypted))}`;
}

export async function decryptSecret(
  stored: string | undefined,
  masterSecret: string
): Promise<string> {
  const trimmed = stored?.trim() || '';
  if (!trimmed) return '';
  if (!trimmed.startsWith('enc:v1:')) {
    // Legacy plaintext fallback
    return trimmed;
  }
  const parts = trimmed.split(':');
  if (parts.length !== 4) return '';
  try {
    const iv = new Uint8Array(fromBase64(parts[2]));
    const cipherBytes = new Uint8Array(fromBase64(parts[3]));
    const key = await deriveAesKey(masterSecret);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipherBytes
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    return '';
  }
}

export async function signQrTicket(
  secret: string,
  ticketId: string,
  teamCode: string
): Promise<string> {
  const hex = await hmacSha256Hex(secret, `ticket:${ticketId}:${teamCode}`);
  return hex.slice(0, 24);
}

export async function verifyQrTicket(
  secret: string,
  ticketId: string,
  teamCode: string,
  signature: string
): Promise<boolean> {
  const expected = await signQrTicket(secret, ticketId, teamCode);
  return constantTimeEqual(expected, signature);
}

export async function createSignedSessionToken(
  secret: string,
  payload: Record<string, unknown>,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const fullPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const sig = await hmacSha256Hex(secret, encoded);
  return `${encoded}.${sig}`;
}

export async function verifySignedSessionToken<
  T extends Record<string, unknown>,
>(secret: string, token: string | undefined | null): Promise<T | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = await hmacSha256Hex(secret, encoded);
  if (!constantTimeEqual(sig, expectedSig)) return null;
  try {
    const raw = new TextDecoder().decode(fromBase64Url(encoded));
    const parsed = JSON.parse(raw) as T & { exp?: number };
    if (
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function utf8ToBase64(input: string): string {
  return toBase64(encoder.encode(input));
}

export const JWT_ISSUER = 'https://amdavadhacks.com';
export const JWT_AUDIENCE = 'amdavad-hacks-web';

async function hmacSha256Base64Url(
  secret: string,
  message: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

/**
 * Mints a standards-compliant RFC 7519 HS256 JWT (`header.payload.signature`)
 * using Web Crypto HMAC-SHA256.
 */
export async function signJwtHs256(
  secret: string,
  payload: Record<string, unknown>,
  ttlSeconds = 60 * 60 * 2
): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const fullPayload = {
    ...payload,
    iss: JWT_ISSUER,
    aud: JWT_AUDIENCE,
    iat: nowSec,
    nbf: nowSec,
    exp: nowSec + ttlSeconds,
    jti: generateSecureToken(12),
  };
  const headerB64 = toBase64Url(encoder.encode(JSON.stringify(header)));
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const sigB64 = await hmacSha256Base64Url(secret, signingInput);
  return `${signingInput}.${sigB64}`;
}

export interface JwtClaims {
  iss?: string;
  aud?: string;
  sub?: string;
  iat?: number;
  nbf?: number;
  exp?: number;
  jti?: string;
  role?: string;
  sid?: string;
  teamCode?: string | null;
  [key: string]: unknown;
}

/**
 * Strictly verifies an RFC 7519 HS256 JWT (rejects `alg: "none"`, wrong issuer,
 * wrong audience, tampered signatures, or expired/not-yet-valid tokens).
 */
export async function verifyJwtHs256<T extends JwtClaims = JwtClaims>(
  secret: string,
  token: string | undefined | null
): Promise<T | null> {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  let header: { alg?: string; typ?: string };
  try {
    header = JSON.parse(new TextDecoder().decode(fromBase64Url(headerB64))) as {
      alg?: string;
      typ?: string;
    };
  } catch {
    return null;
  }
  if (header.alg !== 'HS256' || header.typ !== 'JWT') return null;

  const expectedSig = await hmacSha256Base64Url(
    secret,
    `${headerB64}.${payloadB64}`
  );
  if (!constantTimeEqual(sigB64, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      new TextDecoder().decode(fromBase64Url(payloadB64))
    ) as T;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      parsed.iss !== JWT_ISSUER ||
      parsed.aud !== JWT_AUDIENCE ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= nowSec ||
      (typeof parsed.nbf === 'number' && parsed.nbf > nowSec + 30) ||
      (typeof parsed.iat === 'number' && parsed.iat > nowSec + 30)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
