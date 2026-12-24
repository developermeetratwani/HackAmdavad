import { NextResponse } from 'next/server';
import {
  isFirebaseSyncConfigured,
  isFirebaseWebEnvConfigured,
} from '@/lib/firebase-sync';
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
        backupDatabase: {
          provider: 'firebase-firestore',
          webConfigured: isFirebaseWebEnvConfigured(),
          syncConfigured: isFirebaseSyncConfigured(),
        },
        paymentMode: cfg.paymentMode,
        razorpayEnv: cfg.razorpayEnv,
        razorpayConfigured: Boolean(cfg.razorpayKeyId && cfg.razorpayKeySecret),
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
