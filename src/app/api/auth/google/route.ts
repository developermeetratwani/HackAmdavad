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

    const body = await safeReadJson<{ idToken?: string }>(req);
    const idToken = body?.idToken?.trim() || '';
    if (!idToken) {
      return NextResponse.json(
        { ok: false, error: 'Missing Google sign-in token.' },
        { status: 400 }
      );
    }

    // Verify Firebase RS256 signature BEFORE opening any MongoDB connection
    const verified = await verifyFirebaseIdToken(idToken, {
      providerLabel: 'Google',
      expectedProvider: 'google.com',
    });
    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, error: verified.error },
        { status: 401 }
      );
    }

    const { email, name } = verified.user;
    const clientIp = getClientIp(req);
    const cookieJar = NextResponse.json({ ok: true });

    // Single MongoDB connection for rate limit, user upsert, team lookup, and cookie signing
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const rateCheck = await checkRateLimit({
        db,
        bucket: 'user_google_auth',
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
            source: 'google_signup',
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
          authProvider: 'google',
          event: 'Amdavad Hacks 2027',
          updatedAt: now,
        }
      );

      const leaderTeamCode = matchingTeam?.teamCode || null;
      clearLeaderAndCheckoutCookies(req, cookieJar);
      await Promise.all([
        Promise.all(writes),
        issueUserAuthCookies(req, cookieJar, db, { email, leaderTeamCode }),
        Promise.allSettled([syncPromise]),
      ]);

      return {
        kind: 'ok' as const,
        redirectTo: leaderTeamCode ? '/dashboard' : '/portal',
        user: { email, name: resolvedName },
      };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfterSec);
    }

    const res = NextResponse.json({
      ok: true,
      user: outcome.user,
      redirectTo: outcome.redirectTo,
    });
    cookieJar.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  } catch (err) {
    console.error('Google auth error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to complete Google sign-in.' },
      { status: 500 }
    );
  }
}
