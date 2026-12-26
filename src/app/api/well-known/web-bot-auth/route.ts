import { NextRequest, NextResponse } from 'next/server';
import {
  signDirectoryResponseHeaders,
  WEB_BOT_AUTH_JWKS_JSON,
} from '@/lib/web-bot-auth';

/**
 * Serves the Web Bot Auth HTTP Message Signatures Directory (JWKS)
 * at /.well-known/http-message-signatures-directory (rewritten via src/proxy.ts),
 * signed per draft-ietf-webbotauth-httpsig-protocol when WEB_BOT_AUTH_PRIVATE_JWK
 * is configured as a Worker secret.
 */
const ALLOWED_AUTHORITIES = new Set([
  'amdavadhacks.com',
  'www.amdavadhacks.com',
  'amdavad-hacks.developermeetratwani.workers.dev',
]);

export async function GET(req: NextRequest) {
  const rawHost = (req.headers.get('host') || '').trim().toLowerCase();
  const authority = ALLOWED_AUTHORITIES.has(rawHost)
    ? rawHost
    : 'amdavadhacks.com';
  const sigHeaders = await signDirectoryResponseHeaders(
    authority,
    process.env.WEB_BOT_AUTH_PRIVATE_JWK
  ).catch((err) => {
    console.error('Web Bot Auth directory signing error:', err);
    return {} as Record<string, string>;
  });

  return new NextResponse(WEB_BOT_AUTH_JWKS_JSON, {
    status: 200,
    headers: {
      'Content-Type':
        'application/http-message-signatures-directory+json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*',
      ...sigHeaders,
    },
  });
}
