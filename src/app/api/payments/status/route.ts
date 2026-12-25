import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import {
  addTicketToSessionCookie,
  isPendingOrderOwner,
  setSignedLeaderCookie,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { verifyAndSyncPaymentStatus } from '@/lib/registration-service';
import { getBaseUrl } from '@/lib/validation';
import { PaymentDoc } from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get('orderId')?.trim();
    if (!orderId) {
      return NextResponse.json(
        { error: 'Missing orderId query parameter.' },
        { status: 400 }
      );
    }

    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database connection not configured.' },
        { status: 503 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);
    const out = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'payment_status',
        identifier: clientIp,
        max: 40,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return { rateLimited: rate.retryAfterSec } as const;
      }

      const ownerOk =
        (await isPendingOrderOwner(req, db, orderId)) ||
        (await isAdminAuthenticated(req, db));

      if (!ownerOk) {
        const existing = await db
          .collection<PaymentDoc>('payments')
          .findOne({ merchantOrderId: orderId }, { projection: { status: 1 } });
        if (!existing) {
          return {
            notFound: true,
          } as const;
        }
        // Do not call Razorpay API or expose amount/purpose/PII to non-owners
        return {
          ownerOk: false as const,
          status: existing.status,
        };
      }

      const result = await verifyAndSyncPaymentStatus({
        db,
        merchantOrderId: orderId,
        baseUrl,
      });
      return { ownerOk: true as const, result };
    });

    if ('rateLimited' in out && out.rateLimited) {
      return rateLimitExceededResponse(out.rateLimited);
    }
    if ('notFound' in out) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }
    if (!out.ownerOk) {
      return NextResponse.json({
        ok: true,
        status: out.status,
        merchantOrderId: orderId,
        razorpayOrderId: null,
        razorpayPaymentId: null,
        paymentRef: null,
        purpose: null,
        amountInr: 0,
        seatsPurchased: 0,
        payerName: '',
        payerEmail: '',
        providerMode: 'razorpay',
        providerEnv: 'live',
        paymentMethodDetail: null,
        teamCode: null,
        ticketId: null,
        hasSessionAccess: false,
        hasLeaderAccess: false,
        error: null,
      });
    }

    const { result, ownerOk } = out;
    if (!result.ok && result.status === 'NOT_FOUND') {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }

    const res = NextResponse.json({
      ok: result.ok,
      status: result.status,
      merchantOrderId: orderId,
      razorpayOrderId: ownerOk ? result.payment?.razorpayOrderId || null : null,
      razorpayPaymentId: ownerOk
        ? result.payment?.razorpayPaymentId || null
        : null,
      paymentRef: ownerOk ? result.payment?.razorpayPaymentId || null : null,
      purpose: result.payment?.purpose || null,
      amountInr: result.payment?.amountInr || 0,
      seatsPurchased: result.payment?.seatsPurchased || 1,
      payerName: ownerOk ? result.payment?.payerName || '' : '',
      payerEmail: ownerOk ? result.payment?.payerEmail || '' : '',
      providerMode: result.payment?.providerMode || 'razorpay',
      providerEnv: result.payment?.providerEnv || 'test',
      paymentMethodDetail: ownerOk
        ? result.payment?.paymentMethodDetail || null
        : null,
      teamCode: ownerOk ? result.teamCode || null : null,
      ticketId: ownerOk ? result.ticketId || null : null,
      hasSessionAccess: ownerOk,
      hasLeaderAccess:
        ownerOk &&
        Boolean(result.teamCode) &&
        (result.payment?.purpose === 'team_registration' ||
          result.payment?.purpose === 'add_seats'),
      error: result.error || null,
    });

    if (ownerOk && result.status === 'COMPLETED') {
      await withMongoDb(getDatabaseName(), async (db) => {
        if (result.ticketId) {
          await addTicketToSessionCookie(req, res, db, result.ticketId);
        }
        if (
          result.teamCode &&
          (result.payment?.purpose === 'team_registration' ||
            result.payment?.purpose === 'add_seats')
        ) {
          await setSignedLeaderCookie(req, res, db, result.teamCode);
        }
      });
    }

    return res;
  } catch (err) {
    console.error('Payment status check error:', err);
    return NextResponse.json(
      { error: 'Unable to verify payment status right now.' },
      { status: 500 }
    );
  }
}
