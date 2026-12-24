import { NextRequest, NextResponse } from 'next/server';
import {
  addPendingOrderToCookie,
  REFERRAL_ATTRIBUTION_COOKIE_NAME,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import {
  InitiateCheckoutResult,
  initiateTeamRegistration,
} from '@/lib/registration-service';
import { getEffectiveIntegrations } from '@/lib/settings';
import {
  getBaseUrl,
  safeReadJson,
  validateTeamRegistrationInput,
} from '@/lib/validation';
import { TeamRegistrationInput } from '@/types/registration';

type RegisterOutcome =
  | { kind: 'rate_limited'; retryAfterSec: number }
  | { kind: 'done'; result: InitiateCheckoutResult };

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database is not configured. Set MONGODB_URI in .env.local.' },
        { status: 503 }
      );
    }

    const rawBody = await safeReadJson<Partial<TeamRegistrationInput>>(req);
    if (!rawBody) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }
    const cookieRef =
      rawBody.referralCode === undefined
        ? req.cookies.get(REFERRAL_ATTRIBUTION_COOKIE_NAME)?.value
        : undefined;
    const body: Partial<TeamRegistrationInput> = {
      ...rawBody,
      referralCode: rawBody.referralCode ?? cookieRef,
    };
    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);

    const outcome: RegisterOutcome = await withMongoDb(
      getDatabaseName(),
      async (db) => {
        const rate = await checkRateLimit({
          db,
          bucket: 'register_initiate',
          identifier: clientIp,
          max: 10,
          windowMs: 15 * 60 * 1000,
        });
        if (!rate.allowed) {
          return { kind: 'rate_limited', retryAfterSec: rate.retryAfterSec };
        }

        const cfg = await getEffectiveIntegrations(db);
        const validation = validateTeamRegistrationInput(body, cfg.maxTeamSize);
        if (!validation.ok) {
          return {
            kind: 'done',
            result: { ok: false, statusCode: 400, error: validation.error },
          };
        }

        const result = await initiateTeamRegistration({
          db,
          input: validation.data,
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
        { error: result.error || 'Could not start registration.' },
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
    console.error('Registration initiate error:', err);
    return NextResponse.json(
      { error: 'Unable to process registration right now. Please try again.' },
      { status: 500 }
    );
  }
}
