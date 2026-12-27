import { NextRequest, NextResponse } from 'next/server';
import { formatPrizePoolInr } from '@/lib/prize-pool';
import { EVENT_CONFIG } from '@/config/event';
import { hashPasskeyPbkdf2, verifyPasskeyHash } from '@/lib/crypto-utils';
import { generateQrCodeDataUrl } from '@/lib/email';
import { getVerifiedVolunteerCode } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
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
import {
  computeVolunteerPricing,
  describeDiscount,
  getPublicVolunteerLeaderboard,
  getVolunteerApprovalStatus,
  getVolunteerStatsSummary,
} from '@/lib/volunteers';
import { VolunteerAvailability, VolunteerDoc } from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const data = await withMongoDb(getDatabaseName(), async (db) => {
      const code = await getVerifiedVolunteerCode(req, db);
      if (!code) return null;

      const [volunteer, cfg] = await Promise.all([
        db.collection<VolunteerDoc>('volunteers').findOne({ code }),
        getEffectiveIntegrations(db),
      ]);
      if (!volunteer) return null;

      const approvalStatus = getVolunteerApprovalStatus(volunteer);
      const isApprovedAndActive =
        approvalStatus === 'approved' && volunteer.active === true;

      const pricing = computeVolunteerPricing({
        baseUnitPriceInr: cfg.ticketPriceInr,
        seats: 1,
        volunteer,
      });

      const affiliateUrl = isApprovedAndActive
        ? `${baseUrl}/r/${encodeURIComponent(volunteer.code)}`
        : null;
      const directRegisterUrl = isApprovedAndActive
        ? `${baseUrl}/register?ref=${encodeURIComponent(volunteer.code)}`
        : null;
      const waDiscountLine =
        pricing.discountPerSeatInr > 0
          ? `Use my code *${volunteer.code}* to get ₹${pricing.discountPerSeatInr} OFF per ticket (only ₹${pricing.finalUnitPriceInr}/person)!`
          : `Use my referral code *${volunteer.code}* while registering (₹${cfg.ticketPriceInr}/person)!`;

      const whatsappShareUrl = affiliateUrl
        ? `https://wa.me/?text=${encodeURIComponent(
            `Join ${EVENT_CONFIG.name} (${EVENT_CONFIG.location}) — Prizes worth up to ${formatPrizePoolInr(cfg.prizePoolLabel)}! Solo & Teams (1–4) allowed.\n\n${waDiscountLine}\n\nRegister here: ${affiliateUrl}`
          )}`
        : null;

      const [stats, qrCodeDataUrl, leaderboard] =
        isApprovedAndActive && affiliateUrl
          ? await Promise.all([
              getVolunteerStatsSummary(db, volunteer),
              generateQrCodeDataUrl(affiliateUrl),
              getPublicVolunteerLeaderboard(db, volunteer.code, 25),
            ])
          : [null, null, null];

      return {
        ok: true,
        eventDatesText: cfg.eventDatesText,
        venueText: cfg.venueText,
        volunteer: {
          code: volunteer.code,
          name: volunteer.name,
          email: volunteer.email,
          phone: volunteer.phone,
          organization: volunteer.organization,
          roleTitle: volunteer.roleTitle,
          city: volunteer.city || 'Ahmedabad',
          availability: volunteer.availability || 'both',
          motivation: volunteer.motivation || '',
          active: volunteer.active,
          approvalStatus,
          discountType: volunteer.discountType,
          discountValue: volunteer.discountValue,
          discountLabel: describeDiscount(
            volunteer.discountType,
            volunteer.discountValue
          ),
          finalUnitPriceInr: pricing.finalUnitPriceInr,
          baseUnitPriceInr: pricing.baseUnitPriceInr,
          createdAt: volunteer.createdAt,
        },
        affiliateUrl,
        directRegisterUrl,
        whatsappShareUrl,
        qrCodeDataUrl,
        stats,
        leaderboard,
      };
    });

    if (!data) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('Volunteer dashboard GET error:', err);
    return NextResponse.json(
      { error: 'Unable to load volunteer dashboard.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      name?: string;
      phone?: string;
      organization?: string;
      roleTitle?: string;
      city?: string;
      availability?: VolunteerAvailability;
      motivation?: string;
      currentPin?: string;
      newPin?: string;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const code = await getVerifiedVolunteerCode(req, db);
      if (!code) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const volunteer = await db
        .collection<VolunteerDoc>('volunteers')
        .findOne({ code });
      if (!volunteer) {
        return { ok: false, status: 404, error: 'Volunteer not found.' };
      }
      if (volunteer.approvalStatus === 'rejected') {
        return {
          ok: false,
          status: 403,
          error: 'This volunteer application has been deactivated.',
        };
      }

      const updates: Partial<VolunteerDoc> = {
        updatedAt: new Date(),
      };

      if (typeof body.name === 'string') {
        const trimmed = body.name.trim();
        if (trimmed.length < 2) {
          return {
            ok: false,
            status: 400,
            error: 'Full name must be at least 2 characters.',
          };
        }
        updates.name = trimmed;
      }

      if (typeof body.phone === 'string') {
        if (normalizePhoneDigits(body.phone).length < 10) {
          return {
            ok: false,
            status: 400,
            error: 'Please enter a valid 10-digit phone number.',
          };
        }
        updates.phone = body.phone.trim();
      }

      if (typeof body.organization === 'string') {
        const org = body.organization.trim();
        if (org.length < 2) {
          return {
            ok: false,
            status: 400,
            error: 'Organization must be at least 2 characters.',
          };
        }
        updates.organization = org;
      }

      if (typeof body.roleTitle === 'string' && body.roleTitle.trim()) {
        updates.roleTitle = body.roleTitle.trim().slice(0, 80);
      }
      if (typeof body.city === 'string' && body.city.trim()) {
        updates.city = body.city.trim().slice(0, 80);
      }
      if (
        body.availability === 'both' ||
        body.availability === 'campus_remote' ||
        body.availability === 'onsite_ahmedabad'
      ) {
        updates.availability = body.availability;
      }
      if (typeof body.motivation === 'string') {
        updates.motivation = body.motivation.trim().slice(0, 320);
      }

      if (body.newPin?.trim()) {
        const nextPin = body.newPin.trim();
        if (nextPin.length < 6) {
          return {
            ok: false,
            status: 400,
            error: 'New passcode must be at least 6 characters.',
          };
        }
        if (!body.currentPin?.trim()) {
          return {
            ok: false,
            status: 400,
            error: 'Current passcode is required to set a new passcode.',
          };
        }
        const pinRate = await checkRateLimit({
          db,
          bucket: 'volunteer_pin_change',
          identifier: `${getClientIp(req)}:${code}`,
          max: 8,
          windowMs: 15 * 60 * 1000,
        });
        if (!pinRate.allowed) {
          return {
            ok: false,
            status: 429,
            retryAfterSec: pinRate.retryAfterSec,
          };
        }
        const pinOk = await verifyPasskeyHash(
          body.currentPin.trim(),
          volunteer.pinHash
        );
        if (!pinOk) {
          return {
            ok: false,
            status: 403,
            error: 'Current passcode is incorrect.',
          };
        }
        updates.pinHash = await hashPasskeyPbkdf2(nextPin);
      }

      const updated = await db
        .collection<VolunteerDoc>('volunteers')
        .findOneAndUpdate(
          { code },
          { $set: updates },
          { returnDocument: 'after' }
        );

      return { ok: true, status: 200, volunteer: updated };
    });

    if (
      result.status === 429 &&
      'retryAfterSec' in result &&
      typeof result.retryAfterSec === 'number'
    ) {
      return rateLimitExceededResponse(result.retryAfterSec);
    }

    if (!result.ok || !result.volunteer) {
      return NextResponse.json(
        { error: result.error || 'Unable to update volunteer profile.' },
        { status: result.status }
      );
    }

    return NextResponse.json({
      ok: true,
      volunteer: {
        code: result.volunteer.code,
        name: result.volunteer.name,
        email: result.volunteer.email,
        phone: result.volunteer.phone,
        organization: result.volunteer.organization,
        roleTitle: result.volunteer.roleTitle,
        city: result.volunteer.city || 'Ahmedabad',
        availability: result.volunteer.availability || 'both',
        motivation: result.volunteer.motivation || '',
        active: result.volunteer.active,
      },
    });
  } catch (err) {
    console.error('Volunteer dashboard PATCH error:', err);
    return NextResponse.json(
      { error: 'Unable to update volunteer profile.' },
      { status: 500 }
    );
  }
}
