import { NextRequest, NextResponse } from 'next/server';
import { hashPasskeyPbkdf2 } from '@/lib/crypto-utils';
import {
  clearLeaderAndCheckoutCookies,
  issueUserAuthCookies,
  revokeAllUserSessions,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { verifyAndConsumeEmailOtp } from '@/lib/otp';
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
      otp?: unknown;
      newPassword?: unknown;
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
    const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Email, 6-digit OTP, and new password are required.',
        },
        { status: 400 }
      );
    }
    if (newPassword.length < 6 || newPassword.length > 256) {
      return NextResponse.json(
        { ok: false, error: 'New password must be 6–256 characters.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const [ipRate, rate, globalEmailRate] = await Promise.all([
        checkRateLimit({
          db,
          bucket: 'user_reset_ip',
          identifier: clientIp,
          max: 15,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: 'user_reset_password',
          identifier: `${clientIp}:${email}`,
          max: 10,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: 'user_reset_global',
          identifier: email,
          max: 8,
          windowMs: 60 * 60 * 1000,
        }),
      ]);
      if (!ipRate.allowed || !rate.allowed || !globalEmailRate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: Math.max(
            ipRate.allowed ? 0 : ipRate.retryAfterSec,
            rate.allowed ? 0 : rate.retryAfterSec,
            globalEmailRate.allowed ? 0 : globalEmailRate.retryAfterSec
          ),
        };
      }

      const otpCheck = await verifyAndConsumeEmailOtp({
        db,
        email,
        purpose: 'reset',
        code: otp,
      });
      if (!otpCheck.ok) {
        return { kind: 'error' as const, status: 400, error: otpCheck.error };
      }

      const user = await db
        .collection<UserAccountDoc>('users')
        .findOne({ email });
      if (!user) {
        return {
          kind: 'error' as const,
          status: 404,
          error: 'Account not found for this email.',
        };
      }

      const passwordHash = await hashPasskeyPbkdf2(newPassword);
      const now = new Date();
      await db.collection<UserAccountDoc>('users').updateOne(
        { email },
        {
          $set: {
            passwordHash,
            emailVerified: true,
            lastLoginAt: now,
            updatedAt: now,
          },
        }
      );

      const matchingTeam = await db
        .collection<TeamDoc>('teams')
        .findOne({ 'leader.email': email, status: 'confirmed' });

      await revokeAllUserSessions(db, email);

      const leaderTeamCode = matchingTeam?.teamCode || null;
      const cookieJar = NextResponse.json({ ok: true });
      clearLeaderAndCheckoutCookies(req, cookieJar);
      await issueUserAuthCookies(req, cookieJar, db, {
        email: user.email,
        leaderTeamCode,
      });

      return {
        kind: 'ok' as const,
        email: user.email,
        name: user.name,
        redirectTo: leaderTeamCode ? '/dashboard' : '/portal',
        cookies: cookieJar.cookies.getAll(),
      };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfter);
    }
    if (outcome.kind === 'error') {
      return NextResponse.json(
        { ok: false, error: outcome.error },
        { status: outcome.status }
      );
    }

    const res = NextResponse.json({
      ok: true,
      user: { email: outcome.email, name: outcome.name },
      redirectTo: outcome.redirectTo,
    });
    outcome.cookies.forEach((c) => res.cookies.set(c));
    return res;
  } catch (err) {
    console.error('Password reset error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to reset password.' },
      { status: 500 }
    );
  }
}
