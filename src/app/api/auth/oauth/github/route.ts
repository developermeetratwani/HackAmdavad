import { NextRequest, NextResponse } from 'next/server';
import { generateSecureToken } from '@/lib/crypto-utils';
import {
  buildOAuthErrorRedirect,
  createPkcePair,
  isDirectGithubOAuthEnabled,
  resolveCanonicalOrigin,
  sanitizeInternalNext,
  setOAuthTxCookie,
} from '@/lib/direct-oauth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';

export async function GET(req: NextRequest) {
  const next = sanitizeInternalNext(
    req.nextUrl.searchParams.get('next'),
    '/portal'
  );

  if (!isDirectGithubOAuthEnabled() || !process.env.MONGODB_URI) {
    return buildOAuthErrorRedirect(req, {
      intent: 'user',
      errorCode: 'provider_unavailable',
      next,
    });
  }

  const clientId = process.env.GITHUB_CLIENT_ID!.trim();
  const origin = resolveCanonicalOrigin(req);
  const redirectUri = `${origin}/api/auth/oauth/github/callback`;
  const state = generateSecureToken(24);
  const nonce = generateSecureToken(16);
  const { codeVerifier, codeChallenge } = await createPkcePair();

  const authUrl = new URL('https://github.com/login/oauth/authorize');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', 'read:user user:email');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('allow_signup', 'true');

  const res = NextResponse.redirect(authUrl, { status: 302 });
  try {
    await withMongoDb(getDatabaseName(), async (db) => {
      await setOAuthTxCookie(req, res, db, {
        provider: 'github',
        intent: 'user',
        state,
        nonce,
        codeVerifier,
        next,
      });
    });
  } catch (err) {
    console.error('Direct GitHub OAuth start error:', err);
    return buildOAuthErrorRedirect(req, {
      intent: 'user',
      errorCode: 'exchange_failed',
      next,
    });
  }

  return res;
}
