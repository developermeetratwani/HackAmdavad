import { NextRequest, NextResponse } from 'next/server';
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
  currency?: unknown;
  receipt?: unknown;
  notes?: unknown;
}

export async function POST(req: NextRequest) {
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
    Number.isFinite(parsedAmount) &&
    parsedAmount > MAX_STANDALONE_ORDER_PAISE
  ) {
    return NextResponse.json(
      {
        error: 'Order amount exceeds the maximum permitted limit (₹1,00,000).',
      },
      { status: 400 }
    );
  }

  if (process.env.MONGODB_URI) {
    const clientIp = getClientIp(req);
    const retryAfterSec = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'create_order',
        identifier: clientIp,
        max: 5,
        windowMs: 15 * 60 * 1000,
      });
      return rate.allowed ? 0 : rate.retryAfterSec;
    }).catch(() => 0);

    if (retryAfterSec > 0) {
      return rateLimitExceededResponse(retryAfterSec);
    }
  }

  const result = await createRazorpayOrder({
    amount: body.amount,
    currency: body.currency,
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
