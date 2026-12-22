import { NextRequest, NextResponse } from 'next/server';
import { withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { safeReadJson } from '@/lib/validation';

interface InterestPayload {
  name: string;
  email: string;
  profileType: 'college' | 'school' | 'professional';
  organization: string;
  professionRole?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await safeReadJson<Partial<InterestPayload>>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const name = body.name?.trim().slice(0, 120);
    const email = body.email?.trim().toLowerCase().slice(0, 180);
    const profileType = body.profileType;
    const organization = body.organization?.trim().slice(0, 180);
    const professionRole = body.professionRole?.trim().slice(0, 120) || '';

    if (
      !name ||
      !email ||
      !profileType ||
      !['college', 'school', 'professional'].includes(profileType) ||
      !organization
    ) {
      return NextResponse.json(
        { error: 'Please fill in all required fields.' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        {
          error:
            'Database connection is not configured yet. Please set MONGODB_URI in .env.local.',
        },
        { status: 503 }
      );
    }

    const rawDbName = process.env.MONGODB_DB || 'HacksAmdavad2027';
    const dbName = rawDbName.replace(/\s+/g, '');
    const collectionName =
      process.env.MONGODB_COLLECTION || 'early_bird_interest';
    const clientIp = getClientIp(req);

    const rate = await withMongoDb(dbName, async (db) => {
      const check = await checkRateLimit({
        db,
        bucket: 'interest_submit',
        identifier: clientIp,
        max: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!check.allowed) {
        return check.retryAfterSec;
      }
      const collection = db.collection(collectionName);
      await collection.insertOne({
        name,
        email,
        profileType,
        organization,
        professionRole,
        event: 'Amdavad Hacks 2027',
        createdAt: new Date(),
      });
      return 0;
    });

    if (rate > 0) {
      return rateLimitExceededResponse(rate);
    }

    return NextResponse.json(
      {
        ok: true,
        message: 'Thank you for showing interest in Amdavad Hacks 2027!',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Interest submission error:', err);
    return NextResponse.json(
      { error: 'Unable to submit right now. Please try again later.' },
      { status: 500 }
    );
  }
}
