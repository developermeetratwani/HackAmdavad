import { NextRequest, NextResponse } from 'next/server';
import {
  buildOAuthErrorRedirect,
  clearOAuthTxCookie,
  finalizeDirectOAuthUserLogin,
  isDirectGithubOAuthEnabled,
  readOAuthTxCookie,
  resolveCanonicalOrigin,
  validateOAuthState,
} from '@/lib/direct-oauth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

interface GitHubEmailEntry {
  email?: string;
  primary?: boolean;
  verified?: boolean;
}

interface GitHubUserEntry {
  id?: number;
  name?: string | null;
  login?: string | null;
}

export async function GET(req: NextRequest) {
  if (!isDirectGithubOAuthEnabled() || !process.env.MONGODB_URI) {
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
  const redirectUri = `${origin}/api/auth/oauth/github/callback`;
  const clientId = process.env.GITHUB_CLIENT_ID!.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET!.trim();

  try {
    return await withMongoDb(getDatabaseName(), async (db) => {
      const tx = await readOAuthTxCookie(req, db, 'github');
      const next = tx?.next || '/portal';

      if (providerError) {
        return buildOAuthErrorRedirect(req, {
          intent: 'user',
          errorCode: 'cancelled',
          next,
        });
      }

      if (!tx || !code || !validateOAuthState(tx.state, returnedState)) {
        return buildOAuthErrorRedirect(req, {
          intent: 'user',
          errorCode: 'invalid_state',
          next,
        });
      }

      const rateCheck = await checkRateLimit({
        db,
        bucket: 'user_github_auth',
        identifier: clientIp,
        max: 20,
        windowMs: 15 * 60 * 1000,
      });
      if (!rateCheck.allowed) {
        return buildOAuthErrorRedirect(req, {
          intent: 'user',
          errorCode: 'rate_limited',
          next,
        });
      }

      const tokenRes = await fetch(
        'https://github.com/login/oauth/access_token',
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            client_id: clientId,
            client_secret: clientSecret,
            code,
            redirect_uri: redirectUri,
            code_verifier: tx.codeVerifier,
          }),
        }
      );

      if (!tokenRes.ok) {
        return buildOAuthErrorRedirect(req, {
          intent: 'user',
          errorCode: 'exchange_failed',
          next,
        });
      }

      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      const accessToken = tokenJson.access_token?.trim() || '';
      if (!accessToken) {
        return buildOAuthErrorRedirect(req, {
          intent: 'user',
          errorCode: 'exchange_failed',
          next,
        });
      }

      const ghHeaders = {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'AmdavadHacks2027',
      };

      const [userRes, emailsRes] = await Promise.all([
        fetch('https://api.github.com/user', { headers: ghHeaders }),
        fetch('https://api.github.com/user/emails', { headers: ghHeaders }),
      ]);

      if (!userRes.ok || !emailsRes.ok) {
        return buildOAuthErrorRedirect(req, {
          intent: 'user',
          errorCode: 'exchange_failed',
          next,
        });
      }

      const [ghUser, ghEmails] = await Promise.all([
        userRes.json() as Promise<GitHubUserEntry>,
        emailsRes.json() as Promise<GitHubEmailEntry[]>,
      ]);

      const verifiedEmails = Array.isArray(ghEmails)
        ? ghEmails.filter(
            (e) =>
              e?.verified === true &&
              typeof e.email === 'string' &&
              e.email.includes('@')
          )
        : [];
      const primary =
        verifiedEmails.find((e) => e.primary === true) || verifiedEmails[0];
      const email = primary?.email?.trim().toLowerCase() || '';
      if (!email) {
        return buildOAuthErrorRedirect(req, {
          intent: 'user',
          errorCode: 'email_unverified',
          next,
        });
      }

      const name = (
        ghUser?.name ||
        ghUser?.login ||
        email.split('@')[0] ||
        'Hacker'
      )
        .trim()
        .slice(0, 120);

      const cookieJar = NextResponse.redirect(new URL('/portal', origin), {
        status: 302,
      });
      const { redirectTo } = await finalizeDirectOAuthUserLogin({
        req,
        res: cookieJar,
        db,
        provider: 'github',
        email,
        name,
      });

      const finalRes = NextResponse.redirect(new URL(redirectTo, origin), {
        status: 302,
      });
      cookieJar.cookies.getAll().forEach((c) => finalRes.cookies.set(c));
      clearOAuthTxCookie(req, finalRes);
      return finalRes;
    });
  } catch (err) {
    console.error('Direct GitHub OAuth callback error:', err);
    return buildOAuthErrorRedirect(req, {
      intent: 'user',
      errorCode: 'exchange_failed',
    });
  }
}
