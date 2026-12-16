import { NextRequest, NextResponse } from 'next/server';
import {
  isHttpsRequest,
  REFERRAL_ATTRIBUTION_COOKIE_NAME,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getBaseUrl } from '@/lib/validation';
import {
  findActiveVolunteerByCode,
  isValidVolunteerCode,
  normalizeVolunteerCode,
} from '@/lib/volunteers';
import { VolunteerDoc } from '@/types/registration';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code: rawParam } = await context.params;
  const code = normalizeVolunteerCode(rawParam);
  const baseUrl = getBaseUrl(req);

  if (!isValidVolunteerCode(code) || !process.env.MONGODB_URI) {
    return NextResponse.redirect(`${baseUrl}/register`, 307);
  }

  try {
    const seenCookieName = `ah27_ref_seen_${code}`;
    const alreadyCounted = req.cookies.get(seenCookieName)?.value === '1';

    const volunteer = await withMongoDb(getDatabaseName(), async (db) => {
      const found = await findActiveVolunteerByCode(db, code);
      if (found && !alreadyCounted) {
        await db
          .collection<VolunteerDoc>('volunteers')
          .updateOne({ code: found.code }, { $inc: { linkClicks: 1 } });
      }
      return found;
    });

    if (!volunteer) {
      return NextResponse.redirect(`${baseUrl}/register`, 307);
    }

    const res = NextResponse.redirect(
      `${baseUrl}/register?ref=${encodeURIComponent(volunteer.code)}`,
      307
    );
    const secure = isHttpsRequest(req);
    res.cookies.set(REFERRAL_ATTRIBUTION_COOKIE_NAME, volunteer.code, {
      httpOnly: false,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    if (!alreadyCounted) {
      res.cookies.set(seenCookieName, '1', {
        httpOnly: true,
        sameSite: 'lax',
        secure,
        path: '/',
        maxAge: 60 * 60 * 12,
      });
    }
    return res;
  } catch (err) {
    console.error('Referral redirect error:', err);
    return NextResponse.redirect(`${baseUrl}/register`, 307);
  }
}
