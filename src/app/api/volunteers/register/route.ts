import { NextRequest, NextResponse } from 'next/server';
import { hashPasskeyPbkdf2 } from '@/lib/crypto-utils';
import { sendVolunteerApplicationReceivedEmail } from '@/lib/email';
import { setSignedVolunteerCookie } from '@/lib/leader-auth';
import {
  ensureRegistrationIndexes,
  getDatabaseName,
  withMongoDb,
} from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getEffectiveIntegrations } from '@/lib/settings';
import {
  getBaseUrl,
  normalizePhoneDigits,
  safeReadJson,
} from '@/lib/validation';
import { isValidVolunteerCode, normalizeVolunteerCode } from '@/lib/volunteers';
import { VolunteerAvailability, VolunteerDoc } from '@/types/registration';

function normalizeAvailability(value: unknown): VolunteerAvailability {
  if (value === 'campus_remote' || value === 'onsite_ahmedabad') {
    return value;
  }
  return 'both';
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      name?: string;
      email?: string;
      phone?: string;
      organization?: string;
      roleTitle?: string;
      city?: string;
      availability?: string;
      motivation?: string;
      code?: string;
      pin?: string;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const name = body.name?.trim() || '';
    const email = body.email?.trim().toLowerCase() || '';
    const phone = body.phone?.trim() || '';
    const organization = body.organization?.trim() || '';
    const roleTitle = body.roleTitle?.trim() || 'Campus Ambassador';
    const city = (body.city?.trim() || 'Ahmedabad').slice(0, 80);
    const availability = normalizeAvailability(body.availability);
    const motivation = (body.motivation?.trim() || '').slice(0, 320);
    const code = normalizeVolunteerCode(body.code);
    const pin = body.pin?.trim() || '';

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your full name.' },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }
    if (normalizePhoneDigits(phone).length < 10) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }
    if (organization.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your college, community, or organization.' },
        { status: 400 }
      );
    }
    if (!isValidVolunteerCode(code)) {
      return NextResponse.json(
        {
          error:
            'Referral code must be 3–20 characters using A–Z, 0–9, hyphens, or underscores.',
        },
        { status: 400 }
      );
    }
    if (pin.length < 6) {
      return NextResponse.json(
        {
          error: 'Volunteer dashboard passcode must be at least 6 characters.',
        },
        { status: 400 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);
    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      await ensureRegistrationIndexes(db);
      const rate = await checkRateLimit({
        db,
        bucket: 'volunteer_register',
        identifier: clientIp,
        max: 6,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: rate.retryAfterSec,
        };
      }

      const cfg = await getEffectiveIntegrations(db);
      if (!cfg.allowVolunteerSelfSignup) {
        return {
          kind: 'error' as const,
          status: 403,
          error:
            'Volunteer self-registration is disabled by organizers. Ask an admin to issue your code.',
        };
      }

      const existing = await db
        .collection<VolunteerDoc>('volunteers')
        .findOne({ code });
      if (existing) {
        return {
          kind: 'error' as const,
          status: 409,
          error: `Code "${code}" is already taken. Please pick another unique code.`,
        };
      }

      const pinHash = await hashPasskeyPbkdf2(pin);
      const doc: VolunteerDoc = {
        code,
        name,
        email,
        phone,
        organization,
        roleTitle,
        city,
        availability,
        motivation,
        pinHash,
        discountType: 'none',
        discountValue: 0,
        active: false,
        approvalStatus: 'pending',
        reviewedAt: null,
        linkClicks: 0,
        createdBy: 'self',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.collection<VolunteerDoc>('volunteers').insertOne(doc);
      await sendVolunteerApplicationReceivedEmail({
        db,
        volunteer: doc,
        baseUrl,
      }).catch((err) =>
        console.error('Volunteer application email error:', err)
      );

      return { kind: 'ok' as const, code, pending: true };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfter);
    }
    if (outcome.kind === 'error') {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        pending: true,
        code: outcome.code,
        message:
          'Application submitted! Once an admin approves your account, your referral link and personalized QR code will unlock.',
      },
      { status: 201 }
    );
    await withMongoDb(getDatabaseName(), (db) =>
      setSignedVolunteerCookie(req, res, db, outcome.code)
    );
    return res;
  } catch (err) {
    console.error('Volunteer register error:', err);
    return NextResponse.json(
      { error: 'Unable to create volunteer code right now.' },
      { status: 500 }
    );
  }
}
