import { NextRequest, NextResponse } from 'next/server';
import { verifyPasskeyHash } from '@/lib/crypto-utils';
import {
  getVerifiedVolunteerCode,
  isHttpsRequest,
  setSignedVolunteerCookie,
  VOLUNTEER_COOKIE_NAME,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getEffectiveIntegrations } from '@/lib/settings';
import { isCrossSiteBrowserRequest, safeReadJson } from '@/lib/validation';
import { normalizeVolunteerCode } from '@/lib/volunteers';
import { VolunteerDoc } from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({
        ok: true,
        authenticated: false,
        selfSignupAllowed: true,
      });
    }

    const state = await withMongoDb(getDatabaseName(), async (db) => {
      const [code, cfg] = await Promise.all([
        getVerifiedVolunteerCode(req, db),
        getEffectiveIntegrations(db),
      ]);
      return {
        ok: true,
        authenticated: Boolean(code),
        code,
        selfSignupAllowed: cfg.allowVolunteerSelfSignup,
      };
    });

    return NextResponse.json(state);
  } catch (err) {
    console.error('Volunteer auth GET error:', err);
    return NextResponse.json(
      { error: 'Unable to check volunteer session.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    if (isCrossSiteBrowserRequest(req)) {
      return NextResponse.json(
        { error: 'Cross-site request blocked.' },
        { status: 403 }
      );
    }
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      action?: 'login' | 'logout';
      code?: string;
      email?: string;
      identifier?: string;
      pin?: string;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    if (body.action === 'logout') {
      const res = NextResponse.json({ ok: true, authenticated: false });
      res.cookies.set(VOLUNTEER_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttpsRequest(req),
        path: '/',
        maxAge: 0,
      });
      return res;
    }

    const rawIdentifier =
      typeof (body.identifier ?? body.code ?? body.email) === 'string'
        ? String(body.identifier ?? body.code ?? body.email).trim()
        : '';
    const isEmailLogin = rawIdentifier.includes('@');
    const lookupEmail = isEmailLogin ? rawIdentifier.toLowerCase() : '';
    const code = isEmailLogin ? '' : normalizeVolunteerCode(rawIdentifier);
    const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
    if ((!code && !lookupEmail) || !pin || pin.length > 256) {
      return NextResponse.json(
        { error: 'Volunteer code (or email) and passcode are required.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const rateId = lookupEmail || code;
    const out = await withMongoDb(getDatabaseName(), async (db) => {
      const [ipRate, rate] = await Promise.all([
        checkRateLimit({
          db,
          bucket: 'volunteer_auth_ip',
          identifier: clientIp,
          max: 20,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: 'volunteer_auth',
          identifier: `${clientIp}:${rateId}`,
          max: 10,
          windowMs: 15 * 60 * 1000,
        }),
      ]);
      if (!ipRate.allowed || !rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: Math.max(
            ipRate.allowed ? 0 : ipRate.retryAfterSec,
            rate.allowed ? 0 : rate.retryAfterSec
          ),
        };
      }

      const escapedEmail = lookupEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const volunteer = isEmailLogin
        ? await db.collection<VolunteerDoc>('volunteers').findOne(
            {
              email: {
                $regex: `^${escapedEmail}$`,
                $options: 'i',
              },
            },
            { sort: { active: -1, updatedAt: -1 } }
          )
        : await db.collection<VolunteerDoc>('volunteers').findOne({ code });
      if (!volunteer) {
        return { kind: 'invalid' as const };
      }

      const valid = await verifyPasskeyHash(pin, volunteer.pinHash);
      if (!valid) {
        return { kind: 'invalid' as const };
      }

      return { kind: 'ok' as const, code: volunteer.code };
    });

    if (out.kind === 'rate_limited') {
      return rateLimitExceededResponse(out.retryAfter);
    }
    if (out.kind === 'invalid') {
      return NextResponse.json(
        { error: 'Invalid volunteer code/email or passcode.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      authenticated: true,
      code: out.code,
    });
    await withMongoDb(getDatabaseName(), (db) =>
      setSignedVolunteerCookie(req, res, db, out.code)
    );
    return res;
  } catch (err) {
    console.error('Volunteer auth POST error:', err);
    return NextResponse.json(
      { error: 'Unable to authenticate.' },
      { status: 500 }
    );
  }
}
