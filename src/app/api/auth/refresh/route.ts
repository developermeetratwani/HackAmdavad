import { NextRequest, NextResponse } from 'next/server';
import { refreshUserSessionCookies } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { ok: false, error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const cookieJar = NextResponse.json({ ok: true });
    const refreshed = await withMongoDb(getDatabaseName(), (db) =>
      refreshUserSessionCookies(req, cookieJar, db)
    );

    if (!refreshed) {
      return NextResponse.json(
        { ok: false, authenticated: false, error: 'Session expired.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      authenticated: true,
      redirectTo: refreshed.leaderTeamCode ? '/dashboard' : '/portal',
    });
    cookieJar.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  } catch (err) {
    console.error('Session refresh error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to refresh session.' },
      { status: 500 }
    );
  }
}
