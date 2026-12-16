import { NextRequest, NextResponse } from 'next/server';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getEffectiveIntegrations } from '@/lib/settings';
import {
  computeVolunteerPricing,
  describeDiscount,
  findActiveVolunteerByCode,
  isValidVolunteerCode,
  normalizeVolunteerCode,
} from '@/lib/volunteers';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const rawCode = req.nextUrl.searchParams.get('code') || '';
    const code = normalizeVolunteerCode(rawCode);
    if (!isValidVolunteerCode(code)) {
      return NextResponse.json(
        { valid: false, error: 'Enter a valid 3–20 character referral code.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const out = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'volunteer_validate',
        identifier: clientIp,
        max: 30,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: rate.retryAfterSec,
        };
      }

      const [cfg, volunteer] = await Promise.all([
        getEffectiveIntegrations(db),
        findActiveVolunteerByCode(db, code),
      ]);

      if (!volunteer) {
        return { kind: 'not_found' as const };
      }

      const pricing = computeVolunteerPricing({
        baseUnitPriceInr: cfg.ticketPriceInr,
        seats: 1,
        volunteer,
      });

      return {
        kind: 'ok' as const,
        payload: {
          valid: true,
          code: volunteer.code,
          volunteerName: volunteer.name,
          organization: volunteer.organization,
          discountType: volunteer.discountType,
          discountValue: volunteer.discountValue,
          discountLabel: describeDiscount(
            volunteer.discountType,
            volunteer.discountValue
          ),
          baseUnitPriceInr: pricing.baseUnitPriceInr,
          finalUnitPriceInr: pricing.finalUnitPriceInr,
          discountPerSeatInr: pricing.discountPerSeatInr,
        },
      };
    });

    if (out.kind === 'rate_limited') {
      return rateLimitExceededResponse(out.retryAfter);
    }
    if (out.kind === 'not_found') {
      return NextResponse.json(
        { valid: false, error: `Code "${code}" was not found or is inactive.` },
        { status: 404 }
      );
    }

    return NextResponse.json(out.payload);
  } catch (err) {
    console.error('Volunteer validate error:', err);
    return NextResponse.json(
      { valid: false, error: 'Unable to verify referral code.' },
      { status: 500 }
    );
  }
}
