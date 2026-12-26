import { NextRequest, NextResponse } from 'next/server';
import { verifyPasskeyHash } from '@/lib/crypto-utils';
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

    const body = await safeReadJson<{
      email?: unknown;
      password?: unknown;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase().slice(0, 180)
        : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password || password.length > 256) {
      return NextResponse.json(
        { ok: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const cookieJar = NextResponse.json({ ok: true });
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const [ipRate, rate] = await Promise.all([
        checkRateLimit({
          db,
          bucket: 'user_login_ip',
          identifier: clientIp,
          max: 25,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: 'user_login',
          identifier: `${clientIp}:${email}`,
          max: 12,
          windowMs: 15 * 60 * 1000,
        }),
      ]);
      if (!ipRate.allowed || !rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: Math.max(
            ipRate.allowed ? 0 : ipRate.retryAfterSec,
            rate.allowed ? 0 : rate.retryAfterSec
          ),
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

      const leaderTeamCode = matchingTeam?.teamCode || null;
      clearLeaderAndCheckoutCookies(req, cookieJar);
      await issueUserAuthCookies(req, cookieJar, db, {
        email: user.email,
        leaderTeamCode,
      });

      return {
        kind: 'ok' as const,
        redirectTo: leaderTeamCode ? '/dashboard' : '/portal',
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

    const res = NextResponse.json({
      ok: true,
      user: outcome.user,
      redirectTo: outcome.redirectTo,
    });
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
