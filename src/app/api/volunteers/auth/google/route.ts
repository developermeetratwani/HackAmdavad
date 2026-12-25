import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseIdToken } from '@/lib/firebase-jwt';
import { setSignedVolunteerCookie } from '@/lib/leader-auth';
import {
  ensureRegistrationIndexes,
  getDatabaseName,
  withMongoDb,
} from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { safeReadJson } from '@/lib/validation';
import { VolunteerDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { ok: false, error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{ idToken?: string }>(req);
    const idToken = body?.idToken?.trim() || '';
    if (!idToken) {
      return NextResponse.json(
        { ok: false, error: 'Missing Google sign-in token.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const rateCheck = await withMongoDb(getDatabaseName(), async (db) => {
      await ensureRegistrationIndexes(db);
      return checkRateLimit({
        db,
        bucket: 'volunteer_google_auth',
        identifier: clientIp,
        max: 20,
        windowMs: 15 * 60 * 1000,
      });
    });
    if (!rateCheck.allowed) {
      return rateLimitExceededResponse(rateCheck.retryAfterSec);
    }

    const verified = await verifyFirebaseIdToken(idToken, {
      providerLabel: 'Google',
      expectedProvider: 'google.com',
    });
    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, error: verified.error },
        { status: 401 }
      );
    }

    const { email, name } = verified.user;
    const volunteer = await withMongoDb(getDatabaseName(), (db) =>
      db
        .collection<VolunteerDoc>('volunteers')
        .findOne({ email }, { sort: { active: -1, updatedAt: -1 } })
    );

    if (!volunteer) {
      return NextResponse.json(
        {
          ok: false,
          notRegistered: true,
          email,
          name,
          error:
            'No volunteer account found for this Google email. Apply below to create your volunteer account first.',
        },
        { status: 404 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      authenticated: true,
      code: volunteer.code,
    });
    await withMongoDb(getDatabaseName(), (db) =>
      setSignedVolunteerCookie(req, res, db, volunteer.code)
    );
    return res;
  } catch (err) {
    console.error('Volunteer Google auth error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to complete Google volunteer sign-in.' },
      { status: 500 }
    );
  }
}
