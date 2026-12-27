import { NextRequest, NextResponse } from 'next/server';
import { generateSecureToken } from '@/lib/crypto-utils';
import {
  buildOAuthErrorRedirect,
  createPkcePair,
  isDirectGoogleOAuthEnabled,
  resolveCanonicalOrigin,
  sanitizeInternalNext,
  setOAuthTxCookie,
} from '@/lib/direct-oauth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';

export async function GET(req: NextRequest) {
  const intent =
    req.nextUrl.searchParams.get('intent') === 'volunteer'
      ? 'volunteer'
      : 'user';
  const fallbackNext =
    intent === 'volunteer' ? '/volunteer/dashboard' : '/portal';
  const next = sanitizeInternalNext(
    req.nextUrl.searchParams.get('next'),
    fallbackNext
  );

  if (!isDirectGoogleOAuthEnabled() || !process.env.MONGODB_URI) {
    return buildOAuthErrorRedirect(req, {
      intent,
      errorCode: 'provider_unavailable',
      next,
    });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const origin = resolveCanonicalOrigin(req);
  const redirectUri = `${origin}/api/auth/oauth/google/callback`;
  const state = generateSecureToken(24);
  const nonce = generateSecureToken(24);
  const { codeVerifier, codeChallenge } = await createPkcePair();

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('nonce', nonce);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('prompt', 'select_account');

  const res = NextResponse.redirect(authUrl, { status: 302 });
  try {
    await withMongoDb(getDatabaseName(), async (db) => {
      await setOAuthTxCookie(req, res, db, {
        provider: 'google',
        intent,
        state,
        nonce,
        codeVerifier,
        next,
      });
    });
  } catch (err) {
    console.error('Direct Google OAuth start error:', err);
    return buildOAuthErrorRedirect(req, {
      intent,
      errorCode: 'exchange_failed',
      next,
    });
  }

  return res;
}
