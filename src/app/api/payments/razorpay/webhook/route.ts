import { NextRequest, NextResponse } from 'next/server';
import { syncPaymentToFirebase } from '@/lib/firebase-sync';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';
import { finalizeConfirmedPayment } from '@/lib/registration-service';
import { applyRazorpayRefundToDb } from '@/lib/refund-service';
import { getBaseUrl } from '@/lib/validation';
import { PaymentDoc } from '@/types/registration';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
        error_description?: string | null;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
        status?: string;
        speed_processed?: string;
        acquirer_data?: Record<string, unknown>;
        notes?: Record<string, string | number>;
        created_at?: number;
      };
    };
  };
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature')?.trim() || '';

    const sigCheck = await verifyRazorpayWebhookSignature({
      rawBody,
      signature,
    });

    if (!sigCheck.ok) {
      return NextResponse.json(
        { ok: false, error: sigCheck.error },
        { status: sigCheck.statusCode }
      );
    }

    if (!sigCheck.verified) {
      return NextResponse.json(
        { ok: false, error: 'Invalid Razorpay webhook signature.' },
        { status: 400 }
      );
    }

    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { ok: false, error: 'Database not configured.' },
        { status: 503 }
      );
    }

    let eventBody: RazorpayWebhookPayload;
    try {
      eventBody = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
      return NextResponse.json(
        { ok: false, error: 'Invalid webhook JSON payload.' },
        { status: 400 }
      );
    }

    const eventName = eventBody.event || '';
    const refundEntity = eventBody.payload?.refund?.entity;
    const paymentEntity = eventBody.payload?.payment?.entity;
    const baseUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '') ||
      (req.nextUrl.protocol === 'https:'
        ? req.nextUrl.origin
        : getBaseUrl(req));

    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      if (
        eventName === 'refund.created' ||
        eventName === 'refund.processed' ||
        eventName === 'refund.failed'
      ) {
        const refundId = refundEntity?.id?.trim() || '';
        const paymentId =
          refundEntity?.payment_id?.trim() || paymentEntity?.id?.trim() || '';
        const orderId = paymentEntity?.order_id?.trim() || '';

        if (!refundId || !paymentId) {
          return {
            statusCode: 200,
            body: {
              ok: true,
              ignored: true,
              reason: 'Missing refund/payment ID',
            },
          };
        }

        const payment = await db.collection<PaymentDoc>('payments').findOne({
          $or: [
            { razorpayPaymentId: paymentId },
            ...(orderId ? [{ razorpayOrderId: orderId }] : []),
          ],
        });

        if (!payment) {
          return {
            statusCode: 200,
            body: {
              ok: true,
              ignored: true,
              reason: `No payment found for ${paymentId}`,
            },
          };
        }

        const refundAmountPaise =
          typeof refundEntity?.amount === 'number' && refundEntity.amount > 0
            ? refundEntity.amount
            : payment.amountPaise;

        const mappedStatus: 'pending' | 'processed' | 'failed' =
          eventName === 'refund.processed'
            ? 'processed'
            : eventName === 'refund.failed'
              ? 'failed'
              : 'pending';

        const rrn =
          refundEntity?.acquirer_data &&
          typeof refundEntity.acquirer_data.rrn === 'string'
            ? refundEntity.acquirer_data.rrn
            : null;
        const reason =
          refundEntity?.notes && typeof refundEntity.notes.reason === 'string'
            ? refundEntity.notes.reason
            : null;

        const applied = await applyRazorpayRefundToDb({
          db,
          payment,
          refundId,
          razorpayPaymentId: paymentId,
          amountPaise: refundAmountPaise,
          status: mappedStatus,
          reason,
          speedProcessed: refundEntity?.speed_processed || null,
          rrn,
          createdAt: refundEntity?.created_at
            ? new Date(refundEntity.created_at * 1000)
            : new Date(),
          source: 'razorpay_webhook',
        });

        return {
          statusCode: 200,
          body: {
            ok: true,
            event: eventName,
            duplicate: applied.duplicate,
            refundId,
            merchantOrderId: payment.merchantOrderId,
            teamCode: payment.teamCode,
            status: applied.nextPaymentStatus,
            refundStatus: applied.refundStatus,
            refundedAmountInr: applied.totalRefundedInr,
          },
        };
      }

      if (
        eventName === 'payment.captured' &&
        paymentEntity?.order_id &&
        paymentEntity?.id
      ) {
        const paymentDoc = await db.collection<PaymentDoc>('payments').findOne({
          razorpayOrderId: paymentEntity.order_id,
        });
        if (!paymentDoc) {
          return {
            statusCode: 200,
            body: { ok: true, ignored: true, reason: 'Order not found' },
          };
        }
        if (
          typeof paymentEntity.amount !== 'number' ||
          paymentEntity.amount !== paymentDoc.amountPaise ||
          (paymentEntity.currency && paymentEntity.currency !== 'INR')
        ) {
          return {
            statusCode: 200,
            body: {
              ok: true,
              ignored: true,
              reason: 'Amount or currency mismatch',
            },
          };
        }
        const finalized = await finalizeConfirmedPayment({
          db,
          merchantOrderId: paymentDoc.merchantOrderId,
          razorpayPaymentId: paymentEntity.id,
          paymentMethodDetail: paymentEntity.method
            ? `RAZORPAY_${paymentEntity.method.toUpperCase()}`
            : 'RAZORPAY',
          baseUrl,
          source: 'razorpay_webhook_captured',
          rawEvent: {
            razorpay_order_id: paymentEntity.order_id,
            razorpay_payment_id: paymentEntity.id,
          },
        });
        return {
          statusCode: 200,
          body: {
            ok: finalized.ok,
            event: eventName,
            ticketId: finalized.ticketId || null,
          },
        };
      }

      if (eventName === 'payment.failed' && paymentEntity?.order_id) {
        const updatedPayment = await db
          .collection<PaymentDoc>('payments')
          .findOneAndUpdate(
            {
              razorpayOrderId: paymentEntity.order_id,
              status: { $in: ['INITIATED', 'PENDING'] },
            },
            {
              $set: {
                status: 'FAILED',
                razorpayPaymentId: paymentEntity.id || null,
                failureReason:
                  paymentEntity.error_description ||
                  'Payment failed at Razorpay.',
                updatedAt: new Date(),
              },
              $push: {
                webhookEvents: {
                  receivedAt: new Date(),
                  source: 'razorpay_webhook',
                  status: 'FAILED',
                  raw: { paymentId: paymentEntity.id || null },
                },
              },
            },
            { returnDocument: 'after' }
          );
        if (updatedPayment) {
          await syncPaymentToFirebase(updatedPayment);
        }
        return { statusCode: 200, body: { ok: true, event: eventName } };
      }

      return {
        statusCode: 200,
        body: { ok: true, ignored: true, event: eventName },
      };
    });

    return NextResponse.json(outcome.body, { status: outcome.statusCode });
  } catch (err) {
    console.error('Razorpay webhook error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to process Razorpay webhook.' },
      { status: 500 }
    );
  }
}
