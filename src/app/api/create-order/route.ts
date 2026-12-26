import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { createRazorpayOrder } from '@/lib/razorpay';
import { safeReadJson } from '@/lib/validation';

const MAX_STANDALONE_ORDER_PAISE = 10_000_000; // ₹1,00,000 safety cap

interface CreateOrderRequestBody {
  amount?: unknown;
  receipt?: unknown;
  notes?: unknown;
}

export async function POST(req: NextRequest) {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      { error: 'Service temporarily unavailable.' },
      { status: 503 }
    );
  }

  // Only authenticated organizers may create ad-hoc standalone Razorpay orders;
  // public ticket purchases must go through server-priced /api/register/initiate,
  // /api/join/[inviteCode]/initiate, or /api/team/add-seats.
  let guardResult:
    | { kind: 'unauth' }
    | { kind: 'rate_limited'; retryAfterSec: number }
    | { kind: 'ok' };
  try {
    const clientIp = getClientIp(req);
    guardResult = await withMongoDb(getDatabaseName(), async (db) => {
      const authed = await isAdminAuthenticated(req, db);
      if (!authed) return { kind: 'unauth' as const };
      const rate = await checkRateLimit({
        db,
        bucket: 'create_order',
        identifier: clientIp,
        max: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfterSec: rate.retryAfterSec,
        };
      }
      return { kind: 'ok' as const };
    });
  } catch (err) {
    console.error('create-order guard error:', err);
    // Fail closed if auth/rate-limit DB check fails
    return NextResponse.json(
      { error: 'Unable to verify authorization right now.' },
      { status: 503 }
    );
  }

  if (guardResult.kind === 'unauth') {
    return NextResponse.json(
      { error: 'Admin authentication required for standalone orders.' },
      { status: 401 }
    );
  }
  if (guardResult.kind === 'rate_limited') {
    return rateLimitExceededResponse(guardResult.retryAfterSec);
  }

  const body = await safeReadJson<CreateOrderRequestBody>(req);
  if (!body) {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsedAmount =
    typeof body.amount === 'number'
      ? body.amount
      : typeof body.amount === 'string' && body.amount.trim() !== ''
        ? Number(body.amount)
        : NaN;
  if (
    !Number.isFinite(parsedAmount) ||
    parsedAmount < 100 ||
    parsedAmount > MAX_STANDALONE_ORDER_PAISE
  ) {
    return NextResponse.json(
      {
        error: 'Order amount must be between ₹1 and ₹1,00,000.',
      },
      { status: 400 }
    );
  }

  const result = await createRazorpayOrder({
    amount: Math.round(parsedAmount),
    currency: 'INR',
    receipt: body.receipt,
    notes: body.notes,
  });

  if (!result.ok) {
    if (result.statusCode === 500) {
      console.error('Razorpay create-order error:', result.error);
    }
    return NextResponse.json(
      { error: result.error },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(
    {
      order_id: result.order.order_id,
      amount: result.order.amount,
      currency: result.order.currency,
    },
    { status: 200 }
  );
}
