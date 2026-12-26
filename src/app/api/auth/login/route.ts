import { NextRequest, NextResponse } from 'next/server';
import { verifyPasskeyHash } from '@/lib/crypto-utils';
import {
  clearLeaderAndCheckoutCookies,
  setSignedLeaderCookie,
  setSignedUserCookie,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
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

    const body = await safeReadJson<{
      email?: string;
      password?: string;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const email = body.email?.trim().toLowerCase() || '';
    const password = body.password || '';
    if (!email || !password) {
      return NextResponse.json(
        { ok: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const cookieJar = NextResponse.json({ ok: true });
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'user_login',
        identifier: `${clientIp}:${email}`,
        max: 12,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: rate.retryAfterSec,
        };
      }

      const user = await db
        .collection<UserAccountDoc>('users')
        .findOne({ email });
      if (!user) {
        return { kind: 'invalid' as const };
      }

      const valid = await verifyPasskeyHash(password, user.passwordHash);
      if (!valid) {
        return { kind: 'invalid' as const };
      }

      const [, matchingTeam] = await Promise.all([
        db
          .collection<UserAccountDoc>('users')
          .updateOne(
            { email },
            { $set: { lastLoginAt: new Date(), updatedAt: new Date() } }
          ),
        db
          .collection<TeamDoc>('teams')
          .findOne({ 'leader.email': email, status: 'confirmed' }),
      ]);

      clearLeaderAndCheckoutCookies(req, cookieJar);
      await Promise.all([
        setSignedUserCookie(req, cookieJar, db, user.email),
        matchingTeam?.teamCode
          ? setSignedLeaderCookie(req, cookieJar, db, matchingTeam.teamCode)
          : Promise.resolve(),
      ]);

      return {
        kind: 'ok' as const,
        user: {
          email: user.email,
          name: user.name,
          phone: user.phone || '',
          organization: user.organization || '',
          profileType: user.profileType || 'college',
        },
      };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfter);
    }
    if (outcome.kind === 'invalid') {
      return NextResponse.json(
        { ok: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true, user: outcome.user });
    cookieJar.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  } catch (err) {
    console.error('User login error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to sign in right now.' },
      { status: 500 }
    );
  }
}
