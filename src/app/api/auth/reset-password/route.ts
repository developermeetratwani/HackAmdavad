import { NextRequest, NextResponse } from 'next/server';
import { hashPasskeyPbkdf2 } from '@/lib/crypto-utils';
import {
  clearLeaderAndCheckoutCookies,
  setSignedLeaderCookie,
  setSignedUserCookie,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { verifyAndConsumeEmailOtp } from '@/lib/otp';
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
      otp?: string;
      newPassword?: string;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const email = body.email?.trim().toLowerCase() || '';
    const otp = body.otp?.trim() || '';
    const newPassword = body.newPassword || '';

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Email, 6-digit OTP, and new password are required.',
        },
        { status: 400 }
      );
    }
    if (newPassword.length < 6) {
      return NextResponse.json(
        { ok: false, error: 'New password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'user_reset_password',
        identifier: `${clientIp}:${email}`,
        max: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: rate.retryAfterSec,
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

      return {
        kind: 'ok' as const,
        email: user.email,
        name: user.name,
        leaderTeamCode: matchingTeam?.teamCode || null,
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
    });
    clearLeaderAndCheckoutCookies(req, res);
    await withMongoDb(getDatabaseName(), async (db) => {
      await setSignedUserCookie(req, res, db, outcome.email);
      if (outcome.leaderTeamCode) {
        await setSignedLeaderCookie(req, res, db, outcome.leaderTeamCode);
      }
    });
    return res;
  } catch (err) {
    console.error('Password reset error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to reset password.' },
      { status: 500 }
    );
  }
}
