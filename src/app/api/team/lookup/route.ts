import { NextRequest, NextResponse } from 'next/server';
import { setSignedLeaderCookie } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { normalizePhoneDigits, safeReadJson } from '@/lib/validation';
import { ParticipantDoc, TeamDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      teamCode?: string;
      email?: string;
      leaderEmail?: string;
      phoneLast4?: string;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const teamCode = body.teamCode?.trim().toUpperCase();
    const email = (body.email ?? body.leaderEmail)?.trim().toLowerCase();
    const phoneLast4 = normalizePhoneDigits(body.phoneLast4 || '').slice(-4);

    if (!teamCode || !email || phoneLast4.length !== 4) {
      return NextResponse.json(
        {
          error:
            'Please enter Team Code, your registered Email ID, and the last 4 digits of your mobile number.',
        },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const out = await withMongoDb(getDatabaseName(), async (db) => {
      const [ipRate, rate] = await Promise.all([
        checkRateLimit({
          db,
          bucket: 'team_lookup_ip',
          identifier: clientIp,
          max: 25,
          windowMs: 15 * 60 * 1000,
        }),
        checkRateLimit({
          db,
          bucket: 'team_lookup',
          identifier: `${clientIp}:${teamCode}`,
          max: 10,
          windowMs: 15 * 60 * 1000,
        }),
      ]);
      if (!ipRate.allowed || !rate.allowed) {
        return {
          rateLimited: Math.max(
            ipRate.allowed ? 0 : ipRate.retryAfterSec,
            rate.allowed ? 0 : rate.retryAfterSec
          ),
        } as const;
      }

      const team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode, status: 'confirmed' });
      if (!team) return { found: null } as const;

      const leaderEmailMatch = team.leader.email.trim().toLowerCase() === email;
      const leaderPhoneMatch =
        normalizePhoneDigits(team.leader.phone).slice(-4) === phoneLast4;

      let matched = leaderEmailMatch && leaderPhoneMatch;

      if (!matched) {
        const members = await db
          .collection<ParticipantDoc>('participants')
          .find({ teamCode: team.teamCode })
          .toArray();

        matched = members.some((m) => {
          const emailMatch = m.email.trim().toLowerCase() === email;
          const phoneMatch =
            normalizePhoneDigits(m.phone).slice(-4) === phoneLast4 ||
            normalizePhoneDigits(m.whatsappNumber || '').slice(-4) ===
              phoneLast4;
          return emailMatch && phoneMatch;
        });
      }

      if (!matched) {
        return { found: null } as const;
      }

      return {
        found: {
          teamCode: team.teamCode,
        },
      } as const;
    });

    if ('rateLimited' in out && out.rateLimited) {
      return rateLimitExceededResponse(out.rateLimited);
    }

    if (!out.found) {
      return NextResponse.json(
        {
          error:
            'No matching team member found for that Team Code, email, and mobile number.',
        },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      teamCode: out.found.teamCode,
    });

    await withMongoDb(getDatabaseName(), (db) =>
      setSignedLeaderCookie(req, res, db, out.found!.teamCode)
    );

    return res;
  } catch (err) {
    console.error('Team lookup error:', err);
    return NextResponse.json(
      { error: 'Unable to look up team.' },
      { status: 500 }
    );
  }
}
