import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { hashPasskeyPbkdf2 } from '@/lib/crypto-utils';
import { sendVolunteerWelcomeEmail } from '@/lib/email';
import {
  ensureRegistrationIndexes,
  getDatabaseName,
  withMongoDb,
} from '@/lib/mongodb';
import { getBaseUrl, normalizePhoneDigits } from '@/lib/validation';
import {
  getAllVolunteersLeaderboard,
  getVolunteerApprovalStatus,
  isValidVolunteerCode,
  normalizeVolunteerCode,
} from '@/lib/volunteers';
import {
  TeamDoc,
  VolunteerApprovalStatus,
  VolunteerAvailability,
  VolunteerDiscountType,
  VolunteerDoc,
} from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const list = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) return null;
      return getAllVolunteersLeaderboard(db);
    });

    if (!list) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    return NextResponse.json({ ok: true, volunteers: list });
  } catch (err) {
    console.error('Admin volunteers GET error:', err);
    return NextResponse.json(
      { error: 'Unable to load volunteers leaderboard.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      code?: string;
      name?: string;
      email?: string;
      phone?: string;
      organization?: string;
      roleTitle?: string;
      city?: string;
      availability?: VolunteerAvailability;
      motivation?: string;
      pin?: string;
      discountType?: VolunteerDiscountType;
      discountValue?: number;
    };

    const code = normalizeVolunteerCode(body.code);
    const name = body.name?.trim() || '';
    const email = body.email?.trim().toLowerCase() || '';
    const phone = body.phone?.trim() || '';
    const organization = body.organization?.trim() || '';
    const roleTitle = body.roleTitle?.trim() || 'Campus Ambassador';
    const city = (body.city?.trim() || 'Ahmedabad').slice(0, 80);
    const availability: VolunteerAvailability =
      body.availability === 'campus_remote' ||
      body.availability === 'onsite_ahmedabad'
        ? body.availability
        : 'both';
    const motivation = (body.motivation?.trim() || '').slice(0, 320);
    const pin = body.pin?.trim() || '';
    const discountType: VolunteerDiscountType =
      body.discountType === 'flat_per_seat' || body.discountType === 'percent'
        ? body.discountType
        : 'none';
    const rawDiscount = Number(body.discountValue ?? 0);
    const discountValue = Number.isFinite(rawDiscount)
      ? Math.max(0, Math.min(10000, rawDiscount))
      : 0;

    if (!isValidVolunteerCode(code)) {
      return NextResponse.json(
        { error: 'Code must be 3–20 chars (A-Z, 0-9, -, _).' },
        { status: 400 }
      );
    }
    if (name.length < 2 || !email || normalizePhoneDigits(phone).length < 10) {
      return NextResponse.json(
        {
          error:
            'Volunteer name, valid email, and 10-digit phone are required.',
        },
        { status: 400 }
      );
    }
    if (pin.length < 6) {
      return NextResponse.json(
        { error: 'Volunteer passcode must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }
      await ensureRegistrationIndexes(db);

      const existing = await db
        .collection<VolunteerDoc>('volunteers')
        .findOne({ code });
      if (existing) {
        return {
          ok: false,
          status: 409,
          error: `Volunteer code "${code}" already exists.`,
        };
      }

      const pinHash = await hashPasskeyPbkdf2(pin);
      const doc: VolunteerDoc = {
        code,
        name,
        email,
        phone,
        organization: organization || 'Independent',
        roleTitle,
        city,
        availability,
        motivation,
        pinHash,
        discountType,
        discountValue,
        active: true,
        approvalStatus: 'approved',
        reviewedAt: new Date(),
        linkClicks: 0,
        createdBy: 'admin',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.collection<VolunteerDoc>('volunteers').insertOne(doc);
      await sendVolunteerWelcomeEmail({
        db,
        volunteer: doc,
        baseUrl,
      }).catch((err) => console.error('Admin volunteer email error:', err));

      const leaderboard = await getAllVolunteersLeaderboard(db);
      return { ok: true, status: 201, volunteers: leaderboard };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { ok: true, volunteers: result.volunteers },
      { status: 201 }
    );
  } catch (err) {
    console.error('Admin volunteers POST error:', err);
    return NextResponse.json(
      { error: 'Unable to create volunteer code.' },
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

    const body = (await req.json()) as {
      code?: string;
      active?: boolean;
      approvalStatus?: VolunteerApprovalStatus;
      discountType?: VolunteerDiscountType;
      discountValue?: number;
      newPin?: string;
    };

    const code = normalizeVolunteerCode(body.code);
    if (!isValidVolunteerCode(code)) {
      return NextResponse.json({ error: 'Invalid code.' }, { status: 400 });
    }

    const baseUrl = getBaseUrl(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const existing = await db
        .collection<VolunteerDoc>('volunteers')
        .findOne({ code });
      if (!existing) {
        return { ok: false, status: 404, error: 'Volunteer not found.' };
      }
      const prevStatus = getVolunteerApprovalStatus(existing);

      const updates: Partial<VolunteerDoc> = { updatedAt: new Date() };
      if (typeof body.active === 'boolean') updates.active = body.active;
      if (
        body.approvalStatus === 'approved' ||
        body.approvalStatus === 'rejected' ||
        body.approvalStatus === 'pending'
      ) {
        updates.approvalStatus = body.approvalStatus;
        updates.reviewedAt = new Date();
        if (body.approvalStatus === 'approved') {
          updates.active = true;
        } else if (body.approvalStatus === 'rejected') {
          updates.active = false;
        }
      }
      if (
        body.discountType === 'none' ||
        body.discountType === 'flat_per_seat' ||
        body.discountType === 'percent'
      ) {
        updates.discountType = body.discountType;
      }
      if (body.discountValue !== undefined) {
        const parsed = Number(body.discountValue);
        if (Number.isFinite(parsed)) {
          updates.discountValue = Math.max(0, Math.min(10000, parsed));
        }
      }
      if (body.newPin?.trim()) {
        if (body.newPin.trim().length < 6) {
          return {
            ok: false,
            status: 400,
            error: 'New passcode must be at least 6 characters.',
          };
        }
        updates.pinHash = await hashPasskeyPbkdf2(body.newPin.trim());
      }

      const updated = await db
        .collection<VolunteerDoc>('volunteers')
        .findOneAndUpdate(
          { code },
          { $set: updates },
          { returnDocument: 'after' }
        );
      if (!updated) {
        return { ok: false, status: 404, error: 'Volunteer not found.' };
      }

      if (body.approvalStatus === 'approved' && prevStatus !== 'approved') {
        await sendVolunteerWelcomeEmail({
          db,
          volunteer: updated,
          baseUrl,
        }).catch((err) =>
          console.error('Volunteer approval welcome email error:', err)
        );
      }

      const leaderboard = await getAllVolunteersLeaderboard(db);
      return { ok: true, status: 200, volunteers: leaderboard };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ ok: true, volunteers: result.volunteers });
  } catch (err) {
    console.error('Admin volunteers PATCH error:', err);
    return NextResponse.json(
      { error: 'Unable to update volunteer.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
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
        { error: 'Valid volunteer code query parameter is required.' },
        { status: 400 }
      );
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const existing = await db
        .collection<VolunteerDoc>('volunteers')
        .findOne({ code });
      if (!existing) {
        return { ok: false, status: 404, error: 'Volunteer code not found.' };
      }

      const attributedCount = await db
        .collection<TeamDoc>('teams')
        .countDocuments({ referralCode: code, status: 'confirmed' });
      if (attributedCount > 0) {
        return {
          ok: false,
          status: 409,
          error: `Cannot delete "${code}" because ${attributedCount} confirmed team(s) are attributed to it. Pause it instead.`,
        };
      }

      await db.collection<VolunteerDoc>('volunteers').deleteOne({ code });
      const volunteers = await getAllVolunteersLeaderboard(db);
      return { ok: true, status: 200, volunteers };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ ok: true, volunteers: result.volunteers });
  } catch (err) {
    console.error('Admin volunteers DELETE error:', err);
    return NextResponse.json(
      { error: 'Unable to delete volunteer.' },
      { status: 500 }
    );
  }
}
