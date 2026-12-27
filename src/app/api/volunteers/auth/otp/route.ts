import { NextRequest, NextResponse } from 'next/server';
import {
  constantTimeEqual,
  generateSecureToken,
  sha256Hex,
} from '@/lib/crypto-utils';
import { sendAuthOtpEmail } from '@/lib/email';
import { setSignedVolunteerCookie } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { isCrossSiteBrowserRequest, safeReadJson } from '@/lib/validation';
import { VolunteerDoc } from '@/types/registration';

interface VolunteerEmailOtpDoc {
  email: string;
  salt: string;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  consumed: boolean;
  expiresAt: Date;
  createdAt: Date;
}

const OTP_COLLECTION = 'volunteer_email_otps';
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function generateSixDigitOtp(): string {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / 1_000_000) * 1_000_000;
  let value = 0;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return String(value % 1_000_000).padStart(6, '0');
}

async function computeOtpHash(
  email: string,
  code: string,
  salt: string
): Promise<string> {
  return sha256Hex(`ah27-vol-otp:${email}:${salt}:${code}`);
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
      action?: 'send' | 'verify';
      email?: string;
      otp?: string;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const action = body.action;
    const email = (typeof body.email === 'string' ? body.email : '')
      .trim()
      .toLowerCase()
      .slice(0, 180);

    if (action !== 'send' && action !== 'verify') {
      return NextResponse.json(
        { ok: false, error: 'Invalid action.' },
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

    if (action === 'send') {
      const outcome = await withMongoDb(getDatabaseName(), async (db) => {
        const otpCol = db.collection<VolunteerEmailOtpDoc>(OTP_COLLECTION);
        await otpCol
          .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
          .catch(() => {});

        const [ipRate, pairRate, globalRate] = await Promise.all([
          checkRateLimit({
            db,
            bucket: 'vol_otp_ip',
            identifier: clientIp,
            max: 12,
            windowMs: 15 * 60 * 1000,
          }),
          checkRateLimit({
            db,
            bucket: 'vol_otp_send',
            identifier: `${clientIp}:${email}`,
            max: 5,
            windowMs: 15 * 60 * 1000,
          }),
          checkRateLimit({
            db,
            bucket: 'vol_otp_global',
            identifier: email,
            max: 5,
            windowMs: 60 * 60 * 1000,
          }),
        ]);
        if (!ipRate.allowed || !pairRate.allowed || !globalRate.allowed) {
          return {
            status: 429 as const,
            retryAfterSec: Math.max(
              ipRate.allowed ? 0 : ipRate.retryAfterSec,
              pairRate.allowed ? 0 : pairRate.retryAfterSec,
              globalRate.allowed ? 0 : globalRate.retryAfterSec
            ),
          };
        }

        const cooldown = await checkRateLimit({
          db,
          bucket: 'vol_otp_cooldown',
          identifier: email,
          max: 1,
          windowMs: OTP_COOLDOWN_MS,
        });
        if (!cooldown.allowed) {
          return {
            status: 429 as const,
            retryAfterSec: cooldown.retryAfterSec,
          };
        }

        const volunteer = await db
          .collection<VolunteerDoc>('volunteers')
          .findOne(
            { email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' } },
            { sort: { active: -1, updatedAt: -1 } }
          );

        // Generic response prevents enumerating volunteer emails
        const genericMsg =
          'If a volunteer account exists for that email, a 6-digit login code has been sent from team@amdavadhacks.com.';
        if (!volunteer) {
          return { status: 200 as const, message: genericMsg };
        }

        await otpCol.updateMany(
          { email, consumed: false },
          { $set: { consumed: true } }
        );

        const code = generateSixDigitOtp();
        const salt = generateSecureToken(16);
        const otpHash = await computeOtpHash(email, code, salt);
        const inserted = await otpCol.insertOne({
          email,
          salt,
          otpHash,
          attempts: 0,
          maxAttempts: OTP_MAX_ATTEMPTS,
          consumed: false,
          expiresAt: new Date(Date.now() + OTP_TTL_MS),
          createdAt: new Date(),
        });

        const dispatch = await sendAuthOtpEmail({
          db,
          to: email,
          name: volunteer.name,
          code,
          purpose: 'volunteer_login',
          expiresMinutes: 10,
        });

        if (dispatch.status === 'failed') {
          await otpCol.deleteOne({ _id: inserted.insertedId });
          return {
            status: 502 as const,
            error:
              dispatch.error ||
              'Failed to send login code email. Please try again.',
          };
        }

        return { status: 200 as const, message: genericMsg };
      });

      if (outcome.status === 429) {
        return rateLimitExceededResponse(outcome.retryAfterSec);
      }
      if (outcome.status === 502) {
        return NextResponse.json(
          { ok: false, error: outcome.error },
          { status: 502 }
        );
      }
      return NextResponse.json({ ok: true, message: outcome.message });
    }

    // Verify 6-digit OTP and issue volunteer session cookie directly
    const cleanOtp = (typeof body.otp === 'string' ? body.otp : '').replace(
      /\s+/g,
      ''
    );
    if (!/^\d{6}$/.test(cleanOtp)) {
      return NextResponse.json(
        { ok: false, error: 'Enter the 6-digit login code from your email.' },
        { status: 400 }
      );
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const [ipRate, pairRate] = await Promise.all([
        checkRateLimit({
          db,
          bucket: 'vol_otp_verify_ip',
          identifier: clientIp,
          max: 20,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: 'vol_otp_verify',
          identifier: `${clientIp}:${email}`,
          max: 10,
          windowMs: 15 * 60 * 1000,
        }),
      ]);
      if (!ipRate.allowed || !pairRate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfterSec: Math.max(
            ipRate.allowed ? 0 : ipRate.retryAfterSec,
            pairRate.allowed ? 0 : pairRate.retryAfterSec
          ),
        };
      }

      const otpCol = db.collection<VolunteerEmailOtpDoc>(OTP_COLLECTION);
      const record = await otpCol.findOneAndUpdate(
        {
          email,
          consumed: false,
          expiresAt: { $gt: new Date() },
          attempts: { $lt: OTP_MAX_ATTEMPTS },
        },
        { $inc: { attempts: 1 } },
        { sort: { createdAt: -1 }, returnDocument: 'after' }
      );

      if (!record) {
        return {
          kind: 'invalid' as const,
          error:
            'No active login code found (expired or max attempts reached). Request a new code.',
        };
      }

      const expectedHash = await computeOtpHash(email, cleanOtp, record.salt);
      if (!constantTimeEqual(expectedHash, record.otpHash)) {
        if (record.attempts >= (record.maxAttempts || OTP_MAX_ATTEMPTS)) {
          await otpCol.updateOne(
            { _id: record._id },
            { $set: { consumed: true } }
          );
        }
        return {
          kind: 'invalid' as const,
          error: 'Invalid 6-digit login code.',
        };
      }

      const consumed = await otpCol.findOneAndUpdate(
        { _id: record._id, consumed: false },
        { $set: { consumed: true } },
        { returnDocument: 'after' }
      );
      if (!consumed) {
        return {
          kind: 'invalid' as const,
          error: 'This login code has already been used.',
        };
      }

      const volunteer = await db
        .collection<VolunteerDoc>('volunteers')
        .findOne(
          { email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' } },
          { sort: { active: -1, updatedAt: -1 } }
        );
      if (!volunteer) {
        return {
          kind: 'invalid' as const,
          error: 'No volunteer account found for this email.',
        };
      }

      const okRes = NextResponse.json({
        ok: true,
        authenticated: true,
        code: volunteer.code,
      });
      await setSignedVolunteerCookie(req, okRes, db, volunteer.code);
      return { kind: 'ok' as const, res: okRes };
    });

    if (result.kind === 'rate_limited') {
      return rateLimitExceededResponse(result.retryAfterSec);
    }
    if (result.kind === 'invalid') {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 401 }
      );
    }
    return result.res;
  } catch (err) {
    console.error('Volunteer OTP auth error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to complete email code sign-in.' },
      { status: 500 }
    );
  }
}
