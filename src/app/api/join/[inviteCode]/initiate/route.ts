import { NextRequest, NextResponse } from 'next/server';
import { addPendingOrderToCookie } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import {
  InitiateCheckoutResult,
  initiateSelfPayMemberJoin,
} from '@/lib/registration-service';
import {
  getBaseUrl,
  safeReadJson,
  validateParticipantInput,
} from '@/lib/validation';
import { ParticipantFormInput, TeamDoc } from '@/types/registration';

type JoinInitiateOutcome =
  | { kind: 'rate_limited'; retryAfterSec: number }
  | { kind: 'done'; result: InitiateCheckoutResult };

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

    const outcome: JoinInitiateOutcome = await withMongoDb(
      getDatabaseName(),
      async (db) => {
        const rate = await checkRateLimit({
          db,
          bucket: 'join_initiate',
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

        const result = await initiateSelfPayMemberJoin({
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
    if (!result.ok || !result.merchantOrderId) {
      return NextResponse.json(
        { error: result.error || 'Could not start join checkout.' },
        { status: result.statusCode || 400 }
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        merchantOrderId: result.merchantOrderId,
        razorpayOrderId: result.razorpayOrderId,
        keyId: result.keyId,
        amountPaise: result.amountPaise,
        amountInr: result.amountInr,
        currency: result.currency || 'INR',
        providerMode: result.providerMode,
        providerEnv: result.providerEnv,
      },
      { status: 201 }
    );

    await withMongoDb(getDatabaseName(), (db) =>
      addPendingOrderToCookie(req, res, db, result.merchantOrderId!)
    );

    return res;
  } catch (err) {
    console.error('Join initiate error:', err);
    return NextResponse.json(
      { error: 'Unable to initiate Razorpay checkout for joining team.' },
      { status: 500 }
    );
  }
}
