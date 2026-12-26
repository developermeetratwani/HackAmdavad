import { NextRequest, NextResponse } from 'next/server';
import { revokeUserAuthSession } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true, authenticated: false });
  if (process.env.MONGODB_URI) {
    await withMongoDb(getDatabaseName(), (db) =>
      revokeUserAuthSession(req, res, db)
    ).catch(async () => {
      await revokeUserAuthSession(req, res);
    });
  } else {
    await revokeUserAuthSession(req, res);
  }
  return res;
}
