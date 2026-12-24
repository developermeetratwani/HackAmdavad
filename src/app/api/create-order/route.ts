import { NextRequest, NextResponse } from 'next/server';
import { createRazorpayOrder } from '@/lib/razorpay';
import { safeReadJson } from '@/lib/validation';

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
