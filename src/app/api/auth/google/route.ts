import { NextRequest, NextResponse } from 'next/server';
import { generateSecureToken, hashPasskeyPbkdf2 } from '@/lib/crypto-utils';
import { verifyFirebaseIdToken } from '@/lib/firebase-jwt';
import { syncDocumentToFirestore } from '@/lib/firebase-sync';
import {
  clearLeaderAndCheckoutCookies,
  setSignedLeaderCookie,
  setSignedUserCookie,
} from '@/lib/leader-auth';
import {
  ensureRegistrationIndexes,
  getDatabaseName,
  withMongoDb,
} from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { safeReadJson } from '@/lib/validation';
import { TeamDoc, UserAccountDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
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

    const clientIp = getClientIp(req);
    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, error: verified.error },
        { status: 401 }
      );
    }

    const { email, name } = verified.user;

    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      await ensureRegistrationIndexes(db);

      const rate = await checkRateLimit({
        db,
        bucket: 'user_google_auth',
        identifier: clientIp,
        max: 20,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: rate.retryAfterSec,
        };
      }

      const now = new Date();
      const existing = await db
        .collection<UserAccountDoc>('users')
        .findOne({ email });

      if (!existing) {
        const randomPasswordHash = await hashPasskeyPbkdf2(
          generateSecureToken(24)
        );
        await db.collection<UserAccountDoc>('users').insertOne({
          email,
          name,
          phone: '',
          organization: '',
          profileType: 'college',
          passwordHash: randomPasswordHash,
          emailVerified: true,
          event: 'Amdavad Hacks 2027',
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
        });
      } else {
        await db.collection<UserAccountDoc>('users').updateOne(
          { email },
          {
            $set: {
              emailVerified: true,
              lastLoginAt: now,
              updatedAt: now,
              ...(!existing.name ? { name } : {}),
            },
          }
        );
      }

      const interestCollection =
        process.env.MONGODB_COLLECTION || 'early_bird_interest';
      const existingLead = await db
        .collection(interestCollection)
        .findOne({ email });
      if (!existingLead) {
        await db.collection(interestCollection).insertOne({
          name: existing?.name || name,
          email,
          profileType: existing?.profileType || 'college',
          organization: existing?.organization || 'Not specified',
          professionRole: '',
          event: 'Amdavad Hacks 2027',
          source: 'google_signup',
          status: 'new',
          createdAt: now,
        });
      }

      const matchingTeam = await db
        .collection<TeamDoc>('teams')
        .findOne({ 'leader.email': email, status: 'confirmed' });

      await Promise.allSettled([
        syncDocumentToFirestore('users', email.replace(/[^a-z0-9._-]/g, '_'), {
          email,
          name: existing?.name || name,
          emailVerified: true,
          authProvider: 'google',
          event: 'Amdavad Hacks 2027',
          updatedAt: now,
        }),
      ]);

      return {
        kind: 'ok' as const,
        user: { email, name: existing?.name || name },
        leaderTeamCode: matchingTeam?.teamCode || null,
      };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfter);
    }

    const res = NextResponse.json({ ok: true, user: outcome.user });
    clearLeaderAndCheckoutCookies(req, res);
    await withMongoDb(getDatabaseName(), async (db) => {
      await setSignedUserCookie(req, res, db, outcome.user.email);
      if (outcome.leaderTeamCode) {
        await setSignedLeaderCookie(req, res, db, outcome.leaderTeamCode);
      }
    });
    return res;
  } catch (err) {
    console.error('Google auth error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to complete Google sign-in.' },
      { status: 500 }
    );
  }
}
