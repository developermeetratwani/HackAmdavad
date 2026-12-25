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
import { safeReadJson } from '@/lib/validation';
import { UserAccountDoc } from '@/types/registration';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
      name?: string;
      purpose?: string;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const email = body.email?.trim().toLowerCase().slice(0, 180) || '';
    const name = body.name?.trim().slice(0, 120) || '';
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

      const [ipRate, rate] = await Promise.all([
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
      ]);
      if (!ipRate.allowed || !rate.allowed) {
        return {
          statusCode: 429,
          retryAfterSec: Math.max(
            ipRate.allowed ? 0 : ipRate.retryAfterSec,
            rate.allowed ? 0 : rate.retryAfterSec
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
            error: 'An account with this email already exists. Please sign in.',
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
