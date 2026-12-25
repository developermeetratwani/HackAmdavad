import { NextRequest, NextResponse } from 'next/server';
import { constantTimeEqual } from '@/lib/crypto-utils';
import {
  addPendingOrderToCookie,
  getVerifiedLeaderSessionTeam,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { initiateAddSeatsCheckout } from '@/lib/registration-service';
import { getBaseUrl, safeReadJson } from '@/lib/validation';
import { TeamDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      teamCode?: string;
      key?: string;
      extraSeats?: number;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const teamCode = body.teamCode?.trim().toUpperCase() || '';
    const key = body.key?.trim() || null;
    const rawExtra = Number(body.extraSeats ?? 1);
    if (!Number.isFinite(rawExtra) || rawExtra < 1) {
      return NextResponse.json(
        { error: 'Invalid extraSeats count.' },
        { status: 400 }
      );
    }
    const extraSeats = Math.round(rawExtra);
    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'team_add_seats',
        identifier: clientIp,
        max: 8,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          ok: false as const,
          statusCode: 429 as const,
          retryAfterSec: rate.retryAfterSec,
        };
      }
      const cookieTeam = await getVerifiedLeaderSessionTeam(req, db);
      const effectiveCode = teamCode || cookieTeam || '';
      if (!effectiveCode) {
        return {
          ok: false,
          statusCode: 401,
          error: 'Unauthorized team access.',
        };
      }

      const team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode: effectiveCode, status: 'confirmed' });
      const cookieOk = cookieTeam === effectiveCode;
      const keyOk = Boolean(
        team && key && constantTimeEqual(team.leaderAccessToken, key)
      );
      if (!team || (!cookieOk && !keyOk)) {
        return {
          ok: false,
          statusCode: 401,
          error: 'Unauthorized team access.',
        };
      }

      return initiateAddSeatsCheckout({
        db,
        team,
        extraSeats: Math.max(1, Math.round(extraSeats)),
        baseUrl,
      });
    });

    if ('retryAfterSec' in result) {
      return rateLimitExceededResponse(result.retryAfterSec);
    }

    if (!result.ok || !result.merchantOrderId) {
      return NextResponse.json(
        { error: result.error || 'Could not start add-seats payment.' },
        { status: result.statusCode || 400 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      merchantOrderId: result.merchantOrderId,
      razorpayOrderId: result.razorpayOrderId,
      keyId: result.keyId,
      amountPaise: result.amountPaise,
      amountInr: result.amountInr,
      currency: result.currency || 'INR',
      providerMode: result.providerMode,
      providerEnv: result.providerEnv,
    });

    await withMongoDb(getDatabaseName(), (db) =>
      addPendingOrderToCookie(req, res, db, result.merchantOrderId!)
    );

    return res;
  } catch (err) {
    console.error('Add seats error:', err);
    return NextResponse.json(
      { error: 'Unable to initiate payment for extra seats.' },
      { status: 500 }
    );
  }
}
