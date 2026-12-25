import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  getPublicMaskedIntegrations,
  SaveIntegrationsPayload,
  saveIntegrationsSettings,
} from '@/lib/settings';
import { safeReadJson } from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return null;
      }
      return getPublicMaskedIntegrations(db);
    });

    if (!result) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    return NextResponse.json({ ok: true, settings: result });
  } catch (err) {
    console.error('Admin settings GET error:', err);
    return NextResponse.json(
      { error: 'Unable to load integration settings.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<SaveIntegrationsPayload>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return null;
      }
      return saveIntegrationsSettings(db, body);
    });

    if (!result) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    return NextResponse.json({ ok: true, settings: result });
  } catch (err) {
    console.error('Admin settings PUT error:', err);
    return NextResponse.json(
      { error: 'Unable to save integration settings.' },
      { status: 500 }
    );
  }
}
