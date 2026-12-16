import { Db } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { sha256Hex } from '@/lib/crypto-utils';

interface RateLimitDoc {
  _id: string;
  count: number;
  resetAt: Date;
}

const globalForRateLimit = globalThis as unknown as {
  _rateLimitIndexReady?: Promise<void>;
};

async function ensureRateLimitIndex(db: Db) {
  if (globalForRateLimit._rateLimitIndexReady) {
    return globalForRateLimit._rateLimitIndexReady;
  }
  globalForRateLimit._rateLimitIndexReady = db
    .collection<RateLimitDoc>('rate_limits')
    .createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 })
    .then(() => undefined)
    .catch(() => {
      globalForRateLimit._rateLimitIndexReady = undefined;
    });
  return globalForRateLimit._rateLimitIndexReady;
}

export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown-client';
}

export async function checkRateLimit(opts: {
  db: Db;
  bucket: string;
  identifier: string;
  max: number;
  windowMs: number;
}): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const { db, bucket, identifier, max, windowMs } = opts;
  await ensureRateLimitIndex(db);

  const keyHash = await sha256Hex(`${bucket}:${identifier}`);
  const keyId = `${bucket}:${keyHash.slice(0, 24)}`;
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowMs);

  const collection = db.collection<RateLimitDoc>('rate_limits');
  const existing = await collection.findOne({ _id: keyId });

  if (!existing || existing.resetAt <= now) {
    await collection.updateOne(
      { _id: keyId },
      {
        $set: {
          count: 1,
          resetAt: nextReset,
        },
      },
      { upsert: true }
    );
    return { allowed: true, retryAfterSec: 0 };
  }

  const updated = await collection.findOneAndUpdate(
    { _id: keyId, resetAt: { $gt: now } },
    { $inc: { count: 1 } },
    { returnDocument: 'after' }
  );

  const count = updated?.count ?? existing.count + 1;
  const retryAfterSec = Math.max(
    1,
    Math.ceil((existing.resetAt.getTime() - now.getTime()) / 1000)
  );

  return {
    allowed: count <= max,
    retryAfterSec,
  };
}

export function rateLimitExceededResponse(retryAfterSec: number) {
  return NextResponse.json(
    {
      error: `Too many requests. Please wait ${retryAfterSec} seconds and try again.`,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSec),
      },
    }
  );
}
