import { NextRequest, NextResponse } from 'next/server';
import { constantTimeEqual } from '@/lib/crypto-utils';
import {
  addPendingOrderToCookie,
  getVerifiedLeaderSessionTeam,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { initiateAddSeatsCheckout } from '@/lib/registration-service';
import { getBaseUrl } from '@/lib/validation';
import { TeamDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      teamCode?: string;
      key?: string;
      extraSeats?: number;
    };

    const teamCode = body.teamCode?.trim().toUpperCase() || '';
    const key = body.key?.trim() || null;
    const extraSeats = Number(body.extraSeats || 1);
    const baseUrl = getBaseUrl(req);

    const result = await withMongoDb(getDatabaseName(), async (db) => {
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
