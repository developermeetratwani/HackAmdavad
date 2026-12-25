import { Db } from 'mongodb';
import {
  constantTimeEqual,
  generateSecureToken,
  sha256Hex,
} from '@/lib/crypto-utils';
import { EmailDispatchResult, sendAuthOtpEmail } from '@/lib/email';
import { EmailOtpDoc } from '@/types/registration';

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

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
  purpose: 'signup' | 'reset',
  code: string,
  salt: string
): Promise<string> {
  return sha256Hex(`ah27-otp:${purpose}:${email}:${salt}:${code}`);
}

export async function issueEmailOtp(opts: {
  db: Db;
  email: string;
  purpose: 'signup' | 'reset';
  name?: string;
}): Promise<
  | { ok: true; dispatch: EmailDispatchResult }
  | { ok: false; statusCode: 429 | 502; error: string; retryAfterSec?: number }
> {
  const email = opts.email.trim().toLowerCase();
  const { db, purpose, name } = opts;
  const now = new Date();
  const col = db.collection<EmailOtpDoc>('email_otps');

  const recent = await col.findOne(
    {
      email,
      purpose,
      createdAt: { $gte: new Date(Date.now() - OTP_COOLDOWN_MS) },
    },
    { sort: { createdAt: -1 } }
  );
  if (recent) {
    const elapsedMs = Date.now() - new Date(recent.createdAt).getTime();
    const retryAfterSec = Math.max(
      1,
      Math.ceil((OTP_COOLDOWN_MS - elapsedMs) / 1000)
    );
    return {
      ok: false,
      statusCode: 429,
      retryAfterSec,
      error: `Please wait ${retryAfterSec}s before requesting another code.`,
    };
  }

  // Invalidate any previous unconsumed codes for this email + purpose
  await col.updateMany(
    { email, purpose, consumed: false },
    { $set: { consumed: true } }
  );

  const code = generateSixDigitOtp();
  const salt = generateSecureToken(16);
  const otpHash = await computeOtpHash(email, purpose, code, salt);

  const insertResult = await col.insertOne({
    email,
    purpose,
    salt,
    otpHash,
    attempts: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    consumed: false,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    createdAt: now,
  });

  const dispatch = await sendAuthOtpEmail({
    db,
    to: email,
    name,
    code,
    purpose,
    expiresMinutes: 10,
  });

  if (dispatch.status === 'failed') {
    await col.deleteOne({ _id: insertResult.insertedId });
    return {
      ok: false,
      statusCode: 502,
      error:
        dispatch.error ||
        'Failed to send verification email. Please try again.',
    };
  }

  return { ok: true, dispatch };
}

export async function verifyAndConsumeEmailOtp(opts: {
  db: Db;
  email: string;
  purpose: 'signup' | 'reset';
  code: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = opts.email.trim().toLowerCase();
  const cleanCode = opts.code.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      error: 'Enter the 6-digit verification code from your email.',
    };
  }

  const col = opts.db.collection<EmailOtpDoc>('email_otps');
  const record = await col.findOne(
    { email, purpose: opts.purpose, consumed: false },
    { sort: { createdAt: -1 } }
  );

  if (!record) {
    return {
      ok: false,
      error: 'No active verification code found. Please request a new code.',
    };
  }

  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    await col.updateOne({ _id: record._id }, { $set: { consumed: true } });
    return {
      ok: false,
      error: 'This verification code has expired. Please request a new code.',
    };
  }

  if (record.attempts >= (record.maxAttempts || OTP_MAX_ATTEMPTS)) {
    await col.updateOne({ _id: record._id }, { $set: { consumed: true } });
    return {
      ok: false,
      error: 'Too many invalid attempts. Please request a new code.',
    };
  }

  // Increment attempts before comparison to prevent parallel brute force
  await col.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });

  const expectedHash = await computeOtpHash(
    email,
    opts.purpose,
    cleanCode,
    record.salt
  );

  if (!constantTimeEqual(expectedHash, record.otpHash)) {
    return { ok: false, error: 'Invalid 6-digit verification code.' };
  }

  await col.updateOne({ _id: record._id }, { $set: { consumed: true } });
  return { ok: true };
}
