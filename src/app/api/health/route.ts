import { NextResponse } from 'next/server';
import {
  getDatabaseName,
  isCloudflareWorkersRuntime,
  withMongoDb,
} from '@/lib/mongodb';
import {
  getEffectiveIntegrations,
  resolveEmailTransport,
} from '@/lib/settings';

export async function GET() {
  const runtime = isCloudflareWorkersRuntime()
    ? 'cloudflare-workers'
    : 'nodejs';

  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      {
        ok: false,
        runtime,
        database: 'not_configured',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  try {
    const details = await withMongoDb(getDatabaseName(), async (db) => {
      await db.command({ ping: 1 });
      const cfg = await getEffectiveIntegrations(db);
      return {
        ok: true,
        runtime,
        database: 'connected',
        phonepeMode: cfg.phonepeMode,
        phonepeEnv: cfg.phonepeEnv,
        emailTransport: resolveEmailTransport(cfg),
        registrationOpen: cfg.registrationOpen,
        allowVolunteerSelfSignup: cfg.allowVolunteerSelfSignup,
        adminConfigured: cfg.hasAdminConfigured,
        timestamp: new Date().toISOString(),
      };
    });

    return NextResponse.json(details, { status: 200 });
  } catch (err) {
    console.error('Healthcheck error:', err);
    return NextResponse.json(
      {
        ok: false,
        runtime,
        database: 'error',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
