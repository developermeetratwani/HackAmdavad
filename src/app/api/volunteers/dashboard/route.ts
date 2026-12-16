import { NextRequest, NextResponse } from 'next/server';
import { EVENT_CONFIG } from '@/config/event';
import { getVerifiedVolunteerCode } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl } from '@/lib/validation';
import {
  computeVolunteerPricing,
  describeDiscount,
  getVolunteerStatsSummary,
} from '@/lib/volunteers';
import { VolunteerDoc } from '@/types/registration';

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

      const stats = await getVolunteerStatsSummary(db, volunteer);
      const pricing = computeVolunteerPricing({
        baseUnitPriceInr: cfg.ticketPriceInr,
        seats: 1,
        volunteer,
      });

      const affiliateUrl = `${baseUrl}/r/${encodeURIComponent(volunteer.code)}`;
      const directRegisterUrl = `${baseUrl}/register?ref=${encodeURIComponent(volunteer.code)}`;
      const waDiscountLine =
        pricing.discountPerSeatInr > 0
          ? `Use my code *${volunteer.code}* to get ₹${pricing.discountPerSeatInr} OFF per ticket (only ₹${pricing.finalUnitPriceInr}/person)!`
          : `Use my referral code *${volunteer.code}* while registering (₹${cfg.ticketPriceInr}/person)!`;

      const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
        `Join ${EVENT_CONFIG.name} (${EVENT_CONFIG.location}) — Prizes worth up to ₹60,000! Solo & Teams (1–4) allowed.\n\n${waDiscountLine}\n\nRegister here: ${affiliateUrl}`
      )}`;

      return {
        ok: true,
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
        stats,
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
