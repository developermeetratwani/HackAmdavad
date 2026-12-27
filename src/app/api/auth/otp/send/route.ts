import { NextRequest, NextResponse } from 'next/server';
import {
  ensureRegistrationIndexes,
  getDatabaseName,
  withMongoDb,
} from '@/lib/mongodb';
import { issueEmailOtp } from '@/lib/otp';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { isCrossSiteBrowserRequest, safeReadJson } from '@/lib/validation';
import { UserAccountDoc } from '@/types/registration';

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
      email?: unknown;
      name?: unknown;
      purpose?: unknown;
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
    const name =
      typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const purpose: 'signup' | 'reset' | null =
      body.purpose === 'signup' || body.purpose === 'reset'
        ? body.purpose
        : null;

    if (!purpose) {
      return NextResponse.json(
        { ok: false, error: 'Invalid OTP purpose.' },
        { status: 400 }
      );
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      await ensureRegistrationIndexes(db);

      const [ipRate, rate, globalEmailRate] = await Promise.all([
        checkRateLimit({
          db,
          bucket: 'auth_otp_ip',
          identifier: clientIp,
          max: 12,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: `auth_otp_${purpose}`,
          identifier: `${clientIp}:${email}`,
          max: 5,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: `auth_otp_global_${purpose}`,
          identifier: email,
          max: 5,
          windowMs: 60 * 60 * 1000,
        }),
      ]);
      if (!ipRate.allowed || !rate.allowed || !globalEmailRate.allowed) {
        return {
          statusCode: 429,
          retryAfterSec: Math.max(
            ipRate.allowed ? 0 : ipRate.retryAfterSec,
            rate.allowed ? 0 : rate.retryAfterSec,
            globalEmailRate.allowed ? 0 : globalEmailRate.retryAfterSec
          ),
          payload: {
            ok: false,
            error: 'Too many OTP requests. Try again later.',
          },
        };
      }

      const existing = await db
        .collection<UserAccountDoc>('users')
        .findOne({ email }, { projection: { name: 1 } });

      if (purpose === 'signup' && existing) {
        return {
          statusCode: 409,
          payload: {
            ok: false,
            alreadyExists: true,
            error:
              'This email is already registered. Please sign in or reset your password.',
          },
        };
      }

      // Prevent email enumeration on password reset
      if (purpose === 'reset' && !existing) {
        return {
          statusCode: 200,
          payload: {
            ok: true,
            message:
              'If an account exists for that email, a 6-digit reset code has been sent from team@amdavadhacks.com.',
          },
        };
      }

      const issued = await issueEmailOtp({
        db,
        email,
        purpose,
        name: existing?.name || name || undefined,
      });

      if (!issued.ok) {
        return {
          statusCode: issued.statusCode,
          retryAfterSec: issued.retryAfterSec,
          payload: { ok: false, error: issued.error },
        };
      }

      return {
        statusCode: 200,
        payload: {
          ok: true,
          previewMode: issued.dispatch.provider === 'preview_vault',
          message:
            purpose === 'reset'
              ? 'If an account exists for that email, a 6-digit reset code has been sent from team@amdavadhacks.com.'
              : '6-digit verification code sent from team@amdavadhacks.com! Check your inbox (and spam folder).',
        },
      };
    });

    if (outcome.statusCode === 429 && outcome.retryAfterSec) {
      return rateLimitExceededResponse(outcome.retryAfterSec);
    }

    return NextResponse.json(outcome.payload, { status: outcome.statusCode });
  } catch (err) {
    console.error('Auth OTP send error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to send verification code.' },
      { status: 500 }
    );
  }
}
