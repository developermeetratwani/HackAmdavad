import { NextRequest, NextResponse } from 'next/server';
import { hashPasskeyPbkdf2 } from '@/lib/crypto-utils';
import { syncDocumentToFirestore } from '@/lib/firebase-sync';
import {
  clearLeaderAndCheckoutCookies,
  issueUserAuthCookies,
} from '@/lib/leader-auth';
import {
  ensureRegistrationIndexes,
  getDatabaseName,
  withMongoDb,
} from '@/lib/mongodb';
import { verifyAndConsumeEmailOtp } from '@/lib/otp';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { isCrossSiteBrowserRequest, safeReadJson } from '@/lib/validation';
import { ProfileType, TeamDoc, UserAccountDoc } from '@/types/registration';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
      name?: unknown;
      email?: unknown;
      password?: unknown;
      otp?: unknown;
      phone?: unknown;
      organization?: unknown;
      profileType?: unknown;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const name =
      typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase().slice(0, 180)
        : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
    const phone =
      typeof body.phone === 'string' ? body.phone.trim().slice(0, 24) : '';
    const organization =
      typeof body.organization === 'string'
        ? body.organization.trim().slice(0, 180)
        : '';
    const profileType: ProfileType =
      body.profileType === 'school' || body.profileType === 'professional'
        ? body.profileType
        : 'college';

    if (name.length < 2) {
      return NextResponse.json(
        { ok: false, error: 'Please enter your full name.' },
        { status: 400 }
      );
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }
    if (password.length < 6 || password.length > 256) {
      return NextResponse.json(
        { ok: false, error: 'Password must be 6–256 characters.' },
        { status: 400 }
      );
    }
    if (!/^\d{6}$/.test(otp.replace(/\s+/g, ''))) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Please enter the 6-digit email verification OTP.',
        },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      await ensureRegistrationIndexes(db);

      const rate = await checkRateLimit({
        db,
        bucket: 'user_signup',
        identifier: clientIp,
        max: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: rate.retryAfterSec,
        };
      }

      const existing = await db
        .collection<UserAccountDoc>('users')
        .findOne({ email });
      if (existing) {
        return {
          kind: 'conflict' as const,
          error: 'An account with this email already exists. Please sign in.',
        };
      }

      const otpCheck = await verifyAndConsumeEmailOtp({
        db,
        email,
        purpose: 'signup',
        code: otp,
      });
      if (!otpCheck.ok) {
        return { kind: 'error' as const, status: 400, error: otpCheck.error };
      }

      const now = new Date();
      const passwordHash = await hashPasskeyPbkdf2(password);
      const userDoc: UserAccountDoc = {
        email,
        name,
        phone,
        organization,
        profileType,
        passwordHash,
        emailVerified: true,
        event: 'Amdavad Hacks 2027',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      };

      await db.collection<UserAccountDoc>('users').insertOne(userDoc);

      const interestCollection =
        process.env.MONGODB_COLLECTION || 'early_bird_interest';
      const existingLead = await db
        .collection(interestCollection)
        .findOne({ email });
      if (!existingLead) {
        await db.collection(interestCollection).insertOne({
          name,
          email,
          profileType,
          organization: organization || 'Not specified',
          professionRole: '',
          event: 'Amdavad Hacks 2027',
          source: 'account_signup',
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
          name,
          phone,
          organization,
          profileType,
          emailVerified: true,
          event: 'Amdavad Hacks 2027',
          createdAt: now,
          updatedAt: now,
        }),
      ]);

      return {
        kind: 'ok' as const,
        user: { email, name, phone, organization, profileType },
        leaderTeamCode: matchingTeam?.teamCode || null,
      };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfter);
    }
    if (outcome.kind === 'conflict') {
      return NextResponse.json(
        { ok: false, error: outcome.error },
        { status: 409 }
      );
    }
    if (outcome.kind === 'error') {
      return NextResponse.json(
        { ok: false, error: outcome.error },
        { status: outcome.status }
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        user: outcome.user,
        redirectTo: outcome.leaderTeamCode ? '/dashboard' : '/portal',
      },
      { status: 201 }
    );
    clearLeaderAndCheckoutCookies(req, res);
    await withMongoDb(getDatabaseName(), (db) =>
      issueUserAuthCookies(req, res, db, {
        email: outcome.user.email,
        leaderTeamCode: outcome.leaderTeamCode,
      })
    );
    return res;
  } catch (err) {
    console.error('User signup error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to create account right now.' },
      { status: 500 }
    );
  }
}
