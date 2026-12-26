import { NextResponse } from 'next/server';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';

export async function GET() {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      {
        ok: false,
        database: 'unavailable',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  try {
    await withMongoDb(getDatabaseName(), async (db) => {
      await db.command({ ping: 1 });
    });
    return NextResponse.json(
      { ok: true, database: 'connected', timestamp: new Date().toISOString() },
      { status: 200 }
    );
  } catch (err) {
    console.error('Healthcheck error:', err);
    return NextResponse.json(
      { ok: false, database: 'error', timestamp: new Date().toISOString() },
      { status: 503 }
    );
  }
}
