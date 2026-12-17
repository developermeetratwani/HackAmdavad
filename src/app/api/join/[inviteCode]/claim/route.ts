import { NextRequest, NextResponse } from 'next/server';
import { addTicketToSessionCookie } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { claimPrepaidTeamSeat } from '@/lib/registration-service';
import {
  getBaseUrl,
  safeReadJson,
  validateParticipantInput,
} from '@/lib/validation';
import { ParticipantFormInput, TeamDoc } from '@/types/registration';

type ClaimOutcome =
  | { kind: 'rate_limited'; retryAfterSec: number }
  | {
      kind: 'done';
      result: {
        ok: boolean;
        ticketId?: string;
        qrSignature?: string;
        teamCode?: string;
        error?: string;
        statusCode?: number;
      };
    };

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ inviteCode: string }> }
) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const { inviteCode } = await context.params;
    const rawCode = inviteCode?.trim();
    if (!rawCode || rawCode.length < 10) {
      return NextResponse.json(
        { error: 'Valid invite link code is required.' },
        { status: 400 }
      );
    }

    const body = await safeReadJson<{
      member?: Partial<ParticipantFormInput>;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }
    const validated = validateParticipantInput(body.member, 'Teammate');
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);

    const outcome: ClaimOutcome = await withMongoDb(
      getDatabaseName(),
      async (db) => {
        const rate = await checkRateLimit({
          db,
          bucket: 'join_claim',
          identifier: clientIp,
          max: 15,
          windowMs: 15 * 60 * 1000,
        });
        if (!rate.allowed) {
          return { kind: 'rate_limited', retryAfterSec: rate.retryAfterSec };
        }

        const team = await db.collection<TeamDoc>('teams').findOne({
          status: 'confirmed',
          inviteToken: rawCode,
        });

        if (!team) {
          return {
            kind: 'done',
            result: {
              ok: false,
              statusCode: 404,
              error: 'Invalid team invite link.',
            },
          };
        }

        const result = await claimPrepaidTeamSeat({
          db,
          inviteToken: team.inviteToken,
          member: validated.data,
          baseUrl,
        });
        return { kind: 'done', result };
      }
    );

    if (outcome.kind === 'rate_limited') {
      return rateLimitExceededResponse(outcome.retryAfterSec);
    }

    const { result } = outcome;
    if (!result.ok || !result.ticketId) {
      return NextResponse.json(
        { error: result.error || 'Could not claim seat.' },
        { status: result.statusCode || 400 }
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        ticketId: result.ticketId,
        qrSignature: result.qrSignature,
        teamCode: result.teamCode,
      },
      { status: 201 }
    );

    await withMongoDb(getDatabaseName(), (db) =>
      addTicketToSessionCookie(req, res, db, result.ticketId!)
    );

    return res;
  } catch (err) {
    console.error('Claim seat error:', err);
    return NextResponse.json(
      { error: 'Unable to claim team seat right now.' },
      { status: 500 }
    );
  }
}
