import { NextRequest, NextResponse } from 'next/server';
import { getMongoClient } from '@/lib/mongodb';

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
    const body = (await req.json()) as Partial<SponsorPayload>;

    const contactName = body.contactName?.trim();
    const organization = body.organization?.trim();
    const email = body.email?.trim().toLowerCase();
    const phone = body.phone?.trim();
    const tier = body.tier?.trim();
    const howToHelp = body.howToHelp?.trim();

    if (!contactName || !organization || !email || !phone || !tier || !howToHelp) {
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

    const client = await getMongoClient();
    const rawDbName = process.env.MONGODB_DB || 'HacksAmdavad2027';
    const dbName = rawDbName.replace(/\s+/g, '');

    const db = client.db(dbName);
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
