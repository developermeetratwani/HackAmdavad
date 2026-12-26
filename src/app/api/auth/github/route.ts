import { NextRequest, NextResponse } from 'next/server';
import { generateSecureToken, hashPasskeyPbkdf2 } from '@/lib/crypto-utils';
import { verifyFirebaseIdToken } from '@/lib/firebase-jwt';
import { syncDocumentToFirestore } from '@/lib/firebase-sync';
import {
  clearLeaderAndCheckoutCookies,
  issueUserAuthCookies,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { isCrossSiteBrowserRequest, safeReadJson } from '@/lib/validation';
import { TeamDoc, UserAccountDoc } from '@/types/registration';

interface GitHubEmailRecord {
  email?: string;
  primary?: boolean;
  verified?: boolean;
}

interface GitHubUserRecord {
  id?: number;
  name?: string | null;
  login?: string | null;
}

/**
 * Firebase Auth frequently marks GitHub ID token `email_verified` as false
 * (or omits private emails) even when the user's primary email is verified on
 * GitHub. Verify directly against GitHub's API and cryptographically bind the
 * returned GitHub numeric user ID to Firebase's RS256-signed identity claim.
 */
async function resolveVerifiedGithubIdentity(params: {
  githubAccessToken: string;
  expectedGithubNumericId?: string;
  firebaseEmail: string;
  fallbackName: string;
}): Promise<
  { ok: true; email: string; name: string } | { ok: false; error: string }
> {
  const {
    githubAccessToken,
    expectedGithubNumericId,
    firebaseEmail,
    fallbackName,
  } = params;

  if (!githubAccessToken || !expectedGithubNumericId) {
    return {
      ok: false,
      error:
        'Your GitHub account email could not be verified. Please verify your primary email on GitHub → Settings → Emails, or sign in with Google / Email OTP.',
    };
  }

  const ghHeaders = {
    Authorization: `Bearer ${githubAccessToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'AmdavadHacks2027',
  };

  try {
    const [userRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers: ghHeaders }),
      fetch('https://api.github.com/user/emails', { headers: ghHeaders }),
    ]);

    if (!userRes.ok || !emailsRes.ok) {
      return {
        ok: false,
        error:
          'Unable to verify your email with GitHub. Please allow email access and try again, or sign in with Google / Email OTP.',
      };
    }

    const [ghUser, ghEmails] = await Promise.all([
      userRes.json() as Promise<GitHubUserRecord>,
      emailsRes.json() as Promise<GitHubEmailRecord[]>,
    ]);

    if (
      ghUser?.id === undefined ||
      String(ghUser.id) !== expectedGithubNumericId
    ) {
      return {
        ok: false,
        error: 'GitHub identity mismatch. Please try signing in again.',
      };
    }

    const verifiedEmails = Array.isArray(ghEmails)
      ? ghEmails.filter(
          (entry) =>
            entry?.verified === true &&
            typeof entry.email === 'string' &&
            entry.email.includes('@')
        )
      : [];

    if (verifiedEmails.length === 0) {
      return {
        ok: false,
        error:
          'Your GitHub account has no verified email address. Verify your email under GitHub → Settings → Emails and try again.',
      };
    }

    let matched: GitHubEmailRecord | undefined;
    if (firebaseEmail) {
      matched = verifiedEmails.find(
        (entry) => (entry.email || '').trim().toLowerCase() === firebaseEmail
      );
      if (!matched) {
        return {
          ok: false,
          error:
            'Your primary GitHub email is not verified. Verify it under GitHub → Settings → Emails, or sign in with Google / Email OTP.',
        };
      }
    } else {
      matched =
        verifiedEmails.find((entry) => entry.primary === true) ||
        verifiedEmails[0];
    }

    const resolvedEmail = (matched.email || '').trim().toLowerCase();
    const resolvedName = (
      ghUser.name ||
      fallbackName ||
      ghUser.login ||
      resolvedEmail.split('@')[0] ||
      'Hacker'
    )
      .trim()
      .slice(0, 120);

    return { ok: true, email: resolvedEmail, name: resolvedName };
  } catch (err) {
    console.error('GitHub email verification fetch error:', err);
    return {
      ok: false,
      error:
        'Could not reach GitHub to verify your email. Please try again in a moment.',
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    if (isCrossSiteBrowserRequest(req)) {
      return NextResponse.json(
        { ok: false, error: 'Cross-site request blocked.' },
        { status: 403 }
      );
    }
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { ok: false, error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      idToken?: string;
      githubAccessToken?: string;
    }>(req);
    const idToken = body?.idToken?.trim() || '';
    const githubAccessToken = body?.githubAccessToken?.trim() || '';
    if (!idToken) {
      return NextResponse.json(
        { ok: false, error: 'Missing GitHub sign-in token.' },
        { status: 400 }
      );
    }

    // Verify Firebase RS256 signature BEFORE opening any MongoDB connection
    const verified = await verifyFirebaseIdToken(idToken, {
      providerLabel: 'GitHub',
      expectedProvider: 'github.com',
      allowUnverifiedEmailForGithubCheck: true,
    });
    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, error: verified.error },
        { status: 401 }
      );
    }

    let email = verified.user.email;
    let name = verified.user.name;

    if (!email || !verified.user.emailVerified) {
      const ghCheck = await resolveVerifiedGithubIdentity({
        githubAccessToken,
        expectedGithubNumericId: verified.user.githubNumericId,
        firebaseEmail: email,
        fallbackName: name,
      });
      if (!ghCheck.ok) {
        return NextResponse.json(
          { ok: false, error: ghCheck.error },
          { status: 401 }
        );
      }
      email = ghCheck.email;
      name = ghCheck.name;
    }

    const clientIp = getClientIp(req);
    const resPayload: {
      ok: boolean;
      user?: { email: string; name: string };
      error?: string;
    } = { ok: true };
    const res = NextResponse.json(resPayload);

    // Single MongoDB round-trip connection for rate limit, user upsert, team lookup, and cookie signing
    const dbOutcome = await withMongoDb(getDatabaseName(), async (db) => {
      const rateCheck = await checkRateLimit({
        db,
        bucket: 'user_github_auth',
        identifier: clientIp,
        max: 20,
        windowMs: 15 * 60 * 1000,
      });
      if (!rateCheck.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfterSec: rateCheck.retryAfterSec,
        };
      }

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
        const randomPasswordHash = await hashPasskeyPbkdf2(
          generateSecureToken(24)
        );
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
            source: 'github_signup',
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
          authProvider: 'github',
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

      return {
        kind: 'ok' as const,
        redirectTo: leaderTeamCode ? '/dashboard' : '/portal',
        user: { email, name: resolvedName },
      };
    });

    if (dbOutcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(dbOutcome.retryAfterSec);
    }

    const finalRes = NextResponse.json({
      ok: true,
      user: dbOutcome.user,
      redirectTo: dbOutcome.redirectTo,
    });
    res.cookies.getAll().forEach((c) => finalRes.cookies.set(c));
    return finalRes;
  } catch (err) {
    console.error('GitHub auth error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to complete GitHub sign-in.' },
      { status: 500 }
    );
  }
}
