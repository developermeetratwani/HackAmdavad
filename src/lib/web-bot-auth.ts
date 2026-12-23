import { SITE_URL } from '@/config/seo';

/**
 * Public Ed25519 JWK published at /.well-known/http-message-signatures-directory
 * per IETF Web Bot Auth (draft-ietf-webbotauth-httpsig-protocol).
 * The matching private JWK lives strictly in the Cloudflare Worker secret
 * WEB_BOT_AUTH_PRIVATE_JWK and is never committed to git.
 */
export const WEB_BOT_AUTH_PUBLIC_JWK = {
  kty: 'OKP' as const,
  crv: 'Ed25519' as const,
  x: 'hLtI8BedcuttjdWHPVlOvgcj7jseQeYvF_aTKa7Fqig',
  kid: 'gzJTC0-rpM-YQPryggRJX0TDf5qs89xmOUWpwByrjd8',
  use: 'sig' as const,
  alg: 'EdDSA' as const,
};

export const WEB_BOT_AUTH_JWKS_JSON = JSON.stringify(
  {
    keys: [WEB_BOT_AUTH_PUBLIC_JWK],
  },
  null,
  2
);

const encoder = new TextEncoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

interface Ed25519PrivateJwk {
  kty: 'OKP';
  crv: 'Ed25519';
  x: string;
  d: string;
  kid?: string;
}

async function importPrivateKey(rawJson: string): Promise<CryptoKey> {
  const jwk = JSON.parse(rawJson) as Ed25519PrivateJwk;
  return crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, crv: jwk.crv, x: jwk.x, d: jwk.d },
    { name: 'Ed25519' },
    false,
    ['sign']
  );
}

/**
 * Signs an HTTP Message Signatures Directory response per
 * draft-ietf-webbotauth-httpsig-protocol using RFC 9421 Ed25519.
 */
export async function signDirectoryResponseHeaders(
  authority: string,
  privateJwkJson: string | undefined
): Promise<Record<string, string>> {
  if (!privateJwkJson) return {};

  const created = Math.floor(Date.now() / 1000);
  const expires = created + 3600;
  const sigParams = `("@authority");created=${created};expires=${expires};keyid="${WEB_BOT_AUTH_PUBLIC_JWK.kid}";alg="ed25519";tag="http-message-signatures-directory"`;
  const signatureBase = `"@authority": ${authority}\n"@signature-params": ${sigParams}`;

  const key = await importPrivateKey(privateJwkJson);
  const sigBytes = new Uint8Array(
    await crypto.subtle.sign('Ed25519', key, encoder.encode(signatureBase))
  );

  return {
    'Signature-Input': `sig1=${sigParams}`,
    Signature: `sig1=:${bytesToBase64(sigBytes)}:`,
  };
}

/**
 * Reusable RFC 9421 Web Bot Auth request signer for any future outbound bot/agent
 * HTTP requests sent from Amdavad Hacks Workers.
 */
export async function signWebBotAuthRequestHeaders(
  targetUrl: string,
  privateJwkJson: string
): Promise<Record<string, string>> {
  const url = new URL(targetUrl);
  const created = Math.floor(Date.now() / 1000);
  const expires = created + 300;
  const signatureAgent = `"${SITE_URL}"`;
  const sigParams = `("@authority" "signature-agent");created=${created};expires=${expires};keyid="${WEB_BOT_AUTH_PUBLIC_JWK.kid}";alg="ed25519";tag="web-bot-auth"`;
  const signatureBase = [
    `"@authority": ${url.host}`,
    `"signature-agent": ${signatureAgent}`,
    `"@signature-params": ${sigParams}`,
  ].join('\n');

  const key = await importPrivateKey(privateJwkJson);
  const sigBytes = new Uint8Array(
    await crypto.subtle.sign('Ed25519', key, encoder.encode(signatureBase))
  );

  return {
    'Signature-Agent': signatureAgent,
    'Signature-Input': `sig1=${sigParams}`,
    Signature: `sig1=:${bytesToBase64(sigBytes)}:`,
  };
}
