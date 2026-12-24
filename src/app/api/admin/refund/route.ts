import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  fetchRazorpayPaymentRefunds,
  issueRazorpayRefund,
  MIN_RAZORPAY_AMOUNT_PAISE,
} from '@/lib/razorpay';
import {
  applyRazorpayRefundToDb,
  getPaymentRefundTotals,
} from '@/lib/refund-service';
import { getEffectiveIntegrations } from '@/lib/settings';
import { PaymentDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { ok: false, error: 'Database not configured.' },
        { status: 503 }
      );
    }

    let body: {
      action?: 'refund' | 'sync' | 'sync_all';
      merchantOrderId?: string;
      razorpayPaymentId?: string;
      amountInr?: number;
      amountPaise?: number;
      reason?: string;
      speed?: 'normal' | 'optimum';
    };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const action = body.action || 'refund';

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return {
          statusCode: 401,
          payload: { ok: false, error: 'Unauthorized.' },
        };
      }

      const cfg = await getEffectiveIntegrations(db);
      const credentialsOverride =
        cfg.razorpayKeyId && cfg.razorpayKeySecret
          ? { keyId: cfg.razorpayKeyId, keySecret: cfg.razorpayKeySecret }
          : undefined;

      if (action === 'sync_all') {
        const candidates = await db
          .collection<PaymentDoc>('payments')
          .find({
            razorpayPaymentId: { $regex: '^pay_' },
            status: {
              $in: ['COMPLETED', 'PARTIALLY_REFUNDED', 'REFUNDED'],
            },
          })
          .sort({ createdAt: -1 })
          .limit(100)
          .toArray();

        let checked = 0;
        let syncedRefunds = 0;
        const errors: string[] = [];

        for (const p of candidates) {
          if (!p.razorpayPaymentId) continue;
          checked += 1;
          const fetched = await fetchRazorpayPaymentRefunds(
            p.razorpayPaymentId,
            credentialsOverride
          );
          if (!fetched.ok) {
            errors.push(`${p.merchantOrderId}: ${fetched.error}`);
            continue;
          }
          let latestDoc: PaymentDoc = p;
          for (const rf of fetched.items) {
            const applied = await applyRazorpayRefundToDb({
              db,
              payment: latestDoc,
              refundId: rf.id,
              razorpayPaymentId: rf.paymentId,
              amountPaise: rf.amountPaise,
              status: rf.status,
              reason:
                rf.notes && typeof rf.notes.reason === 'string'
                  ? rf.notes.reason
                  : null,
              speedProcessed: rf.speedProcessed,
              rrn: rf.rrn,
              createdAt: rf.createdAtUnix
                ? new Date(rf.createdAtUnix * 1000)
                : new Date(),
              source: 'razorpay_sync',
            });
            if (applied.payment) latestDoc = applied.payment;
            if (!applied.duplicate) syncedRefunds += 1;
          }
        }

        return {
          statusCode:
            errors.length > 0 && checked === errors.length ? 502 : 200,
          payload: {
            ok: !(errors.length > 0 && checked === errors.length),
            checkedPayments: checked,
            syncedRefunds,
            errors: errors.slice(0, 10),
          },
        };
      }

      const merchantOrderId = body.merchantOrderId?.trim() || '';
      const razorpayPaymentIdInput = body.razorpayPaymentId?.trim() || '';

      if (!merchantOrderId && !razorpayPaymentIdInput) {
        return {
          statusCode: 400,
          payload: {
            ok: false,
            error: 'Provide merchantOrderId or razorpayPaymentId.',
          },
        };
      }

      const payment = await db
        .collection<PaymentDoc>('payments')
        .findOne(
          merchantOrderId
            ? { merchantOrderId }
            : { razorpayPaymentId: razorpayPaymentIdInput }
        );

      if (!payment) {
        return {
          statusCode: 404,
          payload: { ok: false, error: 'Payment record not found.' },
        };
      }

      const payId = payment.razorpayPaymentId?.trim() || '';
      if (!/^pay_[A-Za-z0-9]+$/.test(payId)) {
        return {
          statusCode: 400,
          payload: {
            ok: false,
            error:
              'This payment does not have a confirmed Razorpay Payment ID (pay_...).',
          },
        };
      }

      if (action === 'sync') {
        const fetched = await fetchRazorpayPaymentRefunds(
          payId,
          credentialsOverride
        );
        if (!fetched.ok) {
          return {
            statusCode: fetched.statusCode,
            payload: { ok: false, error: fetched.error },
          };
        }

        let latestDoc: PaymentDoc = payment;
        let syncedCount = 0;
        for (const rf of fetched.items) {
          const applied = await applyRazorpayRefundToDb({
            db,
            payment: latestDoc,
            refundId: rf.id,
            razorpayPaymentId: rf.paymentId,
            amountPaise: rf.amountPaise,
            status: rf.status,
            reason:
              rf.notes && typeof rf.notes.reason === 'string'
                ? rf.notes.reason
                : null,
            speedProcessed: rf.speedProcessed,
            rrn: rf.rrn,
            createdAt: rf.createdAtUnix
              ? new Date(rf.createdAtUnix * 1000)
              : new Date(),
            source: 'razorpay_sync',
          });
          if (applied.payment) latestDoc = applied.payment;
          syncedCount += 1;
        }

        return {
          statusCode: 200,
          payload: {
            ok: true,
            merchantOrderId: payment.merchantOrderId,
            syncedCount,
            status: latestDoc.status,
            refundStatus: latestDoc.refundStatus || null,
            refundedAmountInr: latestDoc.refundAmountInr || 0,
            refunds: latestDoc.refunds || [],
          },
        };
      }

      // action === 'refund'
      if (
        payment.status !== 'COMPLETED' &&
        payment.status !== 'PARTIALLY_REFUNDED'
      ) {
        return {
          statusCode: 409,
          payload: {
            ok: false,
            error: `Cannot refund a payment with status "${payment.status}".`,
          },
        };
      }

      const totals = getPaymentRefundTotals(payment);
      const remainingPaise = Math.max(
        0,
        payment.amountPaise - (totals.processedPaise + totals.pendingPaise)
      );

      if (remainingPaise <= 0) {
        return {
          statusCode: 409,
          payload: {
            ok: false,
            error:
              totals.pendingPaise > 0
                ? 'A full refund is already pending processing at Razorpay.'
                : 'This payment has already been fully refunded.',
          },
        };
      }

      let requestedPaise = remainingPaise;
      if (
        typeof body.amountPaise === 'number' &&
        Number.isFinite(body.amountPaise)
      ) {
        requestedPaise = Math.round(body.amountPaise);
      } else if (
        typeof body.amountInr === 'number' &&
        Number.isFinite(body.amountInr)
      ) {
        requestedPaise = Math.round(body.amountInr * 100);
      }

      if (requestedPaise < MIN_RAZORPAY_AMOUNT_PAISE) {
        return {
          statusCode: 400,
          payload: {
            ok: false,
            error: 'Minimum refund amount is ₹1 (100 paise).',
          },
        };
      }

      if (requestedPaise > remainingPaise) {
        return {
          statusCode: 400,
          payload: {
            ok: false,
            error: `Refund exceeds remaining refundable balance of ₹${(remainingPaise / 100).toFixed(2)}.`,
          },
        };
      }

      const reason =
        typeof body.reason === 'string' && body.reason.trim()
          ? body.reason.trim().slice(0, 200)
          : 'Organizer initiated refund via Admin Console';
      const speed = body.speed === 'optimum' ? 'optimum' : 'normal';

      const issued = await issueRazorpayRefund(
        {
          paymentId: payId,
          amountPaise: requestedPaise,
          speed,
          receipt: `RF_${payment.teamCode}_${Date.now().toString(36)}`.slice(
            0,
            40
          ),
          notes: {
            teamCode: payment.teamCode,
            merchantOrderId: payment.merchantOrderId,
            reason,
          },
        },
        credentialsOverride
      );

      if (!issued.ok) {
        return {
          statusCode: issued.statusCode,
          payload: { ok: false, error: issued.error },
        };
      }

      const applied = await applyRazorpayRefundToDb({
        db,
        payment,
        refundId: issued.refund.id,
        razorpayPaymentId: payId,
        amountPaise: issued.refund.amountPaise || requestedPaise,
        status: issued.refund.status,
        reason,
        speedProcessed: issued.refund.speedProcessed,
        rrn: issued.refund.rrn,
        createdAt: issued.refund.createdAtUnix
          ? new Date(issued.refund.createdAtUnix * 1000)
          : new Date(),
        source: 'admin_console',
      });

      return {
        statusCode: 200,
        payload: {
          ok: true,
          refund: issued.refund,
          merchantOrderId: payment.merchantOrderId,
          teamCode: payment.teamCode,
          status: applied.nextPaymentStatus,
          refundStatus: applied.refundStatus,
          refundedAmountInr: applied.totalRefundedInr,
        },
      };
    });

    return NextResponse.json(result.payload, { status: result.statusCode });
  } catch (err) {
    console.error('Admin refund error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to process refund request.' },
      { status: 500 }
    );
  }
}
