import { NextRequest, NextResponse } from 'next/server';
import { withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { safeReadJson } from '@/lib/validation';

interface SponsorPayload {
  contactName: string;
  organization: string;
  email: string;
  phone: string;
  tier: string;
  howToHelp: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await safeReadJson<Partial<SponsorPayload>>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const contactName = body.contactName?.trim().slice(0, 120);
    const organization = body.organization?.trim().slice(0, 180);
    const email = body.email?.trim().toLowerCase().slice(0, 180);
    const phone = body.phone?.trim().slice(0, 32);
    const tier = body.tier?.trim().slice(0, 80);
    const howToHelp = body.howToHelp?.trim().slice(0, 2000);

    if (
      !contactName ||
      !organization ||
      !email ||
      !phone ||
      !tier ||
      !howToHelp
    ) {
      return NextResponse.json(
        { error: 'Please complete all required fields.' },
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
        { error: 'Database connection is not configured yet.' },
        { status: 503 }
      );
    }

    const rawDbName = process.env.MONGODB_DB || 'HacksAmdavad2027';
    const dbName = rawDbName.replace(/\s+/g, '');
    const clientIp = getClientIp(req);

    const rate = await withMongoDb(dbName, async (db) => {
      const check = await checkRateLimit({
        db,
        bucket: 'sponsor_submit',
        identifier: clientIp,
        max: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!check.allowed) {
        return check.retryAfterSec;
      }
      const collection = db.collection('sponsor_enquiries');
      await collection.insertOne({
        contactName,
        organization,
        email,
        phone,
        tier,
        howToHelp,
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
        message:
          'Thank you! Your sponsorship enquiry has been saved for Amdavad Hacks 2027.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Sponsor enquiry error:', err);
    return NextResponse.json(
      { error: 'Unable to submit right now. Please try again later.' },
      { status: 500 }
    );
  }
}
