import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseIdToken } from '@/lib/firebase-jwt';
import { setSignedVolunteerCookie } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { isCrossSiteBrowserRequest, safeReadJson } from '@/lib/validation';
import { VolunteerDoc } from '@/types/registration';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

    const body = await safeReadJson<{ idToken?: string }>(req);
    const idToken = body?.idToken?.trim() || '';
    if (!idToken) {
      return NextResponse.json(
        { ok: false, error: 'Missing Google sign-in token.' },
        { status: 400 }
      );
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
    const clientIp = getClientIp(req);

    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const rateCheck = await checkRateLimit({
        db,
        bucket: 'volunteer_google_auth',
        identifier: clientIp,
        max: 20,
        windowMs: 15 * 60 * 1000,
      });
      if (!rateCheck.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfterSec: rateCheck.retryAfterSec,
        };
      }

      const volunteer = await db
        .collection<VolunteerDoc>('volunteers')
        .findOne(
          { email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' } },
          { sort: { active: -1, updatedAt: -1 } }
        );

      if (!volunteer) {
        return { kind: 'not_found' as const };
      }

      const okRes = NextResponse.json({
        ok: true,
        authenticated: true,
        code: volunteer.code,
      });
      await setSignedVolunteerCookie(req, okRes, db, volunteer.code);
      return { kind: 'ok' as const, res: okRes };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfterSec);
    }

    if (outcome.kind === 'not_found') {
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

    return outcome.res;
  } catch (err) {
    console.error('Volunteer Google auth error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to complete Google volunteer sign-in.' },
      { status: 500 }
    );
  }
}
