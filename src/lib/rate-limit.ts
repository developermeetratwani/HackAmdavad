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

import { isCloudflareWorkersRuntime } from '@/lib/mongodb';

export function getClientIp(req: NextRequest): string {
  // Only trust cf-connecting-ip when actually running on Cloudflare Workers
  if (isCloudflareWorkersRuntime()) {
    const cfIp = req.headers.get('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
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
  try {
    const resetDoc = await collection.findOneAndUpdate(
      { _id: keyId, resetAt: { $lte: now } },
      { $set: { count: 1, resetAt: nextReset } },
      { returnDocument: 'after' }
    );
    if (resetDoc) {
      return { allowed: true, retryAfterSec: 0 };
    }

    const incremented = await collection.findOneAndUpdate(
      { _id: keyId, resetAt: { $gt: now } },
      { $inc: { count: 1 } },
      { returnDocument: 'after' }
    );
    if (incremented) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil(
          (new Date(incremented.resetAt).getTime() - now.getTime()) / 1000
        )
      );
      return {
        allowed: incremented.count <= max,
        retryAfterSec,
      };
    }

    await collection.insertOne({ _id: keyId, count: 1, resetAt: nextReset });
    return { allowed: true, retryAfterSec: 0 };
  } catch (err) {
    // Handle concurrent first-insert race atomically via increment retry
    const isDup =
      err &&
      typeof err === 'object' &&
      'code' in err &&
      (err as { code?: number }).code === 11000;
    if (!isDup) throw err;
    const retry = await collection.findOneAndUpdate(
      { _id: keyId },
      { $inc: { count: 1 } },
      { returnDocument: 'after' }
    );
    if (!retry) return { allowed: true, retryAfterSec: 0 };
    const retryAfterSec = Math.max(
      1,
      Math.ceil((new Date(retry.resetAt).getTime() - now.getTime()) / 1000)
    );
    return {
      allowed: retry.count <= max,
      retryAfterSec,
    };
  }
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
