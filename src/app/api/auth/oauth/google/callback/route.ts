import { NextRequest, NextResponse } from 'next/server';
import {
  buildOAuthErrorRedirect,
  clearOAuthTxCookie,
  finalizeDirectOAuthUserLogin,
  isDirectGoogleOAuthEnabled,
  readOAuthTxCookie,
  resolveCanonicalOrigin,
  validateOAuthState,
  verifyGoogleIdTokenOidc,
} from '@/lib/direct-oauth';
import { setSignedVolunteerCookie } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { VolunteerDoc } from '@/types/registration';

export async function GET(req: NextRequest) {
  if (!isDirectGoogleOAuthEnabled() || !process.env.MONGODB_URI) {
    return buildOAuthErrorRedirect(req, {
      intent: 'user',
      errorCode: 'provider_unavailable',
    });
  }

  const sp = req.nextUrl.searchParams;
  const providerError = sp.get('error');
  const code = sp.get('code')?.trim() || '';
  const returnedState = sp.get('state')?.trim() || '';
  const clientIp = getClientIp(req);
  const origin = resolveCanonicalOrigin(req);
  const redirectUri = `${origin}/api/auth/oauth/google/callback`;
  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!.trim();

  try {
    return await withMongoDb(getDatabaseName(), async (db) => {
      const tx = await readOAuthTxCookie(req, db, 'google');
      const intent = tx?.intent || 'user';
      const next =
        tx?.next ||
        (intent === 'volunteer' ? '/volunteer/dashboard' : '/portal');

      if (providerError) {
        return buildOAuthErrorRedirect(req, {
          intent,
          errorCode: 'cancelled',
          next,
        });
      }

      if (!tx || !code || !validateOAuthState(tx.state, returnedState)) {
        return buildOAuthErrorRedirect(req, {
          intent,
          errorCode: 'invalid_state',
          next,
        });
      }

      const rateCheck = await checkRateLimit({
        db,
        bucket:
          intent === 'volunteer' ? 'volunteer_google_auth' : 'user_google_auth',
        identifier: clientIp,
        max: 20,
        windowMs: 15 * 60 * 1000,
      });
      if (!rateCheck.allowed) {
        return buildOAuthErrorRedirect(req, {
          intent,
          errorCode: 'rate_limited',
          next,
        });
      }

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          code_verifier: tx.codeVerifier,
        }),
      });

      if (!tokenRes.ok) {
        return buildOAuthErrorRedirect(req, {
          intent,
          errorCode: 'exchange_failed',
          next,
        });
      }

      const tokenJson = (await tokenRes.json()) as { id_token?: string };
      if (!tokenJson.id_token) {
        return buildOAuthErrorRedirect(req, {
          intent,
          errorCode: 'exchange_failed',
          next,
        });
      }

      const verified = await verifyGoogleIdTokenOidc(tokenJson.id_token, {
        clientId,
        expectedNonce: tx.nonce,
      });
      if (!verified.ok) {
        return buildOAuthErrorRedirect(req, {
          intent,
          errorCode: verified.errorCode,
          next,
        });
      }

      if (intent === 'volunteer') {
        const escapedEmail = verified.email.replace(
          /[.*+?^${}()|[\]\\]/g,
          '\\$&'
        );
        const volunteer = await db
          .collection<VolunteerDoc>('volunteers')
          .findOne(
            {
              email: {
                $regex: `^${escapedEmail}$`,
                $options: 'i',
              },
            },
            { sort: { active: -1, updatedAt: -1 } }
          );
        if (!volunteer) {
          return buildOAuthErrorRedirect(req, {
            intent: 'volunteer',
            errorCode: 'volunteer_not_found',
            next,
          });
        }
        const res = NextResponse.redirect(
          new URL('/volunteer/dashboard', origin),
          { status: 302 }
        );
        clearOAuthTxCookie(req, res);
        await setSignedVolunteerCookie(req, res, db, volunteer.code);
        return res;
      }

      const cookieJar = NextResponse.redirect(new URL('/portal', origin), {
        status: 302,
      });
      const { redirectTo } = await finalizeDirectOAuthUserLogin({
        req,
        res: cookieJar,
        db,
        provider: 'google',
        email: verified.email,
        name: verified.name,
      });

      const finalRes = NextResponse.redirect(new URL(redirectTo, origin), {
        status: 302,
      });
      cookieJar.cookies.getAll().forEach((c) => finalRes.cookies.set(c));
      clearOAuthTxCookie(req, finalRes);
      return finalRes;
    });
  } catch (err) {
    console.error('Direct Google OAuth callback error:', err);
    return buildOAuthErrorRedirect(req, {
      intent: 'user',
      errorCode: 'exchange_failed',
    });
  }
}
