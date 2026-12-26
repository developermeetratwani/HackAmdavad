import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionCookie,
  isAdminAuthenticated,
} from '@/lib/admin-auth';
import { isHttpsRequest } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import {
  getEffectiveIntegrations,
  isAdminUiSetupAllowed,
  setupInitialAdminPasskey,
  verifyAdminPasskey,
} from '@/lib/settings';
import { isCrossSiteBrowserRequest, safeReadJson } from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({
        ok: true,
        authenticated: false,
        adminConfigured: false,
        setupAllowed: false,
        dbConfigured: false,
      });
    }

    const state = await withMongoDb(getDatabaseName(), async (db) => {
      const cfg = await getEffectiveIntegrations(db);
      const authenticated = await isAdminAuthenticated(req, db);
      return {
        ok: true,
        authenticated,
        adminConfigured: cfg.hasAdminConfigured,
        setupAllowed: isAdminUiSetupAllowed(),
        envKeyActive: Boolean(process.env.ADMIN_ACCESS_KEY?.trim()),
        dbConfigured: true,
      };
    });

    return NextResponse.json(state);
  } catch (err) {
    console.error('Admin session GET error:', err);
    return NextResponse.json(
      { error: 'Unable to check admin session.' },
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
      action?: 'login' | 'setup' | 'logout';
      passkey?: string;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    if (body.action === 'logout') {
      const res = NextResponse.json({ ok: true, authenticated: false });
      res.cookies.set(ADMIN_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'strict',
        secure: isHttpsRequest(req),
        path: '/',
        maxAge: 0,
      });
      return res;
    }

    const passkey = typeof body.passkey === 'string' ? body.passkey.trim() : '';
    if (!passkey) {
      return NextResponse.json(
        { error: 'Passkey is required.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'admin_auth',
        identifier: clientIp,
        max: 8,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return { ok: false, status: 429, retryAfter: rate.retryAfterSec };
      }

      if (body.action === 'setup') {
        const setup = await setupInitialAdminPasskey(db, passkey);
        if (!setup.ok) {
          return { ok: false, status: 403, error: setup.error };
        }
        const cookieToken = await createAdminSessionCookie(db);
        return { ok: true, status: 200, cookieToken };
      }

      const valid = await verifyAdminPasskey(db, passkey);
      if (!valid) {
        return { ok: false, status: 401, error: 'Invalid admin passkey.' };
      }
      const cookieToken = await createAdminSessionCookie(db);
      return { ok: true, status: 200, cookieToken };
    });

    if (result.status === 429 && result.retryAfter) {
      return rateLimitExceededResponse(result.retryAfter);
    }

    if (!result.ok || !result.cookieToken) {
      return NextResponse.json(
        { error: result.error || 'Authentication failed.' },
        { status: result.status || 401 }
      );
    }

    const res = NextResponse.json({ ok: true, authenticated: true });
    res.cookies.set(ADMIN_COOKIE_NAME, result.cookieToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch (err) {
    console.error('Admin auth POST error:', err);
    return NextResponse.json(
      { error: 'Unable to authenticate.' },
      { status: 500 }
    );
  }
}
