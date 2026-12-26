import { NextRequest, NextResponse } from 'next/server';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { safeReadJson } from '@/lib/validation';
import { ParticipantDoc, TeamDoc } from '@/types/registration';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        {
          ok: true,
          emailAvailable: true,
          teamNameAvailable: true,
        },
        { status: 200 }
      );
    }

    const body = await safeReadJson<{ email?: string; teamName?: string }>(req);
    if (!body) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const email = body.email?.trim().toLowerCase() || '';
    const teamName = body.teamName?.trim() || '';
    const clientIp = getClientIp(req);

    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'register_check_availability',
        identifier: clientIp,
        max: 60,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfterSec: rate.retryAfterSec,
        };
      }

      let emailAvailable = true;
      let emailMessage: string | undefined;
      if (email && EMAIL_REGEX.test(email)) {
        const existingParticipant = await db
          .collection<ParticipantDoc>('participants')
          .findOne({ email }, { projection: { _id: 1 } });
        if (existingParticipant) {
          emailAvailable = false;
          emailMessage =
            'This email is already registered for Amdavad Hacks 2027. Sign in at /dashboard or use a different email address.';
        }
      }

      let teamNameAvailable = true;
      let teamNameMessage: string | undefined;
      if (teamName.length >= 2) {
        const teamNameNormalized = teamName
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim();
        const existingTeam = await db
          .collection<TeamDoc>('teams')
          .findOne({ teamNameNormalized }, { projection: { _id: 1 } });
        if (existingTeam) {
          teamNameAvailable = false;
          teamNameMessage =
            'This team name is already taken. Please choose another unique name.';
        }
      }

      return {
        kind: 'ok' as const,
        emailAvailable,
        emailMessage,
        teamNameAvailable,
        teamNameMessage,
      };
    });

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfterSec);
    }

    return NextResponse.json({
      ok: true,
      emailAvailable: outcome.emailAvailable,
      ...(outcome.emailMessage ? { emailMessage: outcome.emailMessage } : {}),
      teamNameAvailable: outcome.teamNameAvailable,
      ...(outcome.teamNameMessage
        ? { teamNameMessage: outcome.teamNameMessage }
        : {}),
    });
  } catch (err) {
    console.error('Availability check error:', err);
    return NextResponse.json(
      { ok: false, error: 'Could not check availability right now.' },
      { status: 500 }
    );
  }
}
