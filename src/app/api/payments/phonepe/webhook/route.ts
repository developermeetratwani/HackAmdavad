import { NextRequest, NextResponse } from 'next/server';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkPhonePeOrderStatus,
  verifyPhonePeV1WebhookSignature,
  verifyPhonePeV2WebhookAuth,
} from '@/lib/phonepe';
import { finalizeConfirmedPayment } from '@/lib/registration-service';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl } from '@/lib/validation';
import { PaymentDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const rawBody = (await req.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const xVerify = req.headers.get('x-verify');
    const authHeader = req.headers.get('authorization');

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const cfg = await getEffectiveIntegrations(db);

      // PhonePe PG v1 Callback: { response: "<base64 json>" }
      if (typeof rawBody.response === 'string') {
        const verified = await verifyPhonePeV1WebhookSignature(
          cfg,
          rawBody.response,
          xVerify
        );
        if (!verified) {
          return {
            ok: false,
            statusCode: 401,
            error: 'Invalid X-VERIFY signature.',
          };
        }

        const decoded = JSON.parse(atob(rawBody.response)) as {
          code?: string;
          data?: {
            merchantTransactionId?: string;
            transactionId?: string;
            amount?: number;
            paymentInstrument?: { type?: string };
          };
        };

        const merchantOrderId = decoded?.data?.merchantTransactionId;
        if (!merchantOrderId) {
          return {
            ok: false,
            statusCode: 400,
            error: 'Missing merchantTransactionId.',
          };
        }

        const existingPayment = await db
          .collection<PaymentDoc>('payments')
          .findOne({ merchantOrderId });
        if (!existingPayment || existingPayment.providerMode !== 'phonepe_v1') {
          return {
            ok: false,
            statusCode: 400,
            error: 'Order does not match PhonePe v1 gateway.',
          };
        }

        if (decoded.code === 'PAYMENT_SUCCESS') {
          const settledAmount = decoded.data?.amount;
          if (
            typeof settledAmount === 'number' &&
            settledAmount !== existingPayment.amountPaise
          ) {
            await db.collection<PaymentDoc>('payments').updateOne(
              { merchantOrderId, status: { $in: ['INITIATED', 'PENDING'] } },
              {
                $set: {
                  status: 'FAILED',
                  failureReason: `Amount mismatch: expected ${existingPayment.amountPaise} paise, got ${settledAmount} paise.`,
                  updatedAt: new Date(),
                },
                $push: {
                  webhookEvents: {
                    receivedAt: new Date(),
                    source: 'phonepe_v1_webhook',
                    status: 'AMOUNT_MISMATCH',
                    raw: decoded,
                  },
                },
              }
            );
            return {
              ok: false,
              statusCode: 400,
              error: 'Settled payment amount does not match order total.',
            };
          }

          await finalizeConfirmedPayment({
            db,
            merchantOrderId,
            phonepeTransactionId: decoded.data?.transactionId || null,
            paymentMethodDetail:
              decoded.data?.paymentInstrument?.type || 'PHONEPE_V1',
            baseUrl,
            source: 'phonepe_v1_webhook',
            rawEvent: decoded,
          });
        } else {
          const nextStatus =
            decoded.code === 'PAYMENT_EXPIRED' ? 'EXPIRED' : 'FAILED';
          await db.collection<PaymentDoc>('payments').updateOne(
            { merchantOrderId, status: { $in: ['INITIATED', 'PENDING'] } },
            {
              $set: {
                status: nextStatus,
                failureReason: decoded.code || 'Payment failed in callback.',
                updatedAt: new Date(),
              },
              $push: {
                webhookEvents: {
                  receivedAt: new Date(),
                  source: 'phonepe_v1_webhook',
                  status: nextStatus,
                  raw: decoded,
                },
              },
            }
          );
        }

        return { ok: true, statusCode: 200 };
      }

      // PhonePe Checkout v2 Webhook
      const payload = (rawBody.payload || rawBody) as {
        merchantOrderId?: string;
        orderId?: string;
        amount?: number;
        state?: string;
        paymentDetails?: Array<{
          transactionId?: string;
          paymentMode?: string;
        }>;
      };

      const merchantOrderId = payload?.merchantOrderId;
      if (!merchantOrderId) {
        return {
          ok: false,
          statusCode: 400,
          error: 'Missing merchantOrderId in webhook.',
        };
      }

      const existingPayment = await db
        .collection<PaymentDoc>('payments')
        .findOne({ merchantOrderId });
      if (!existingPayment || existingPayment.providerMode !== 'phonepe_v2') {
        return {
          ok: false,
          statusCode: 400,
          error: 'Order does not match PhonePe v2 gateway.',
        };
      }

      const authVerified = await verifyPhonePeV2WebhookAuth(cfg, authHeader);
      if (!authVerified) {
        // Re-verify directly with PhonePe v2 Status API before trusting unauthenticated payload
        const verifiedStatus = await checkPhonePeOrderStatus(
          cfg,
          merchantOrderId,
          'phonepe_v2'
        );
        if (verifiedStatus.state === 'COMPLETED') {
          if (
            typeof verifiedStatus.amountPaise === 'number' &&
            verifiedStatus.amountPaise !== existingPayment.amountPaise
          ) {
            return {
              ok: false,
              statusCode: 400,
              error: 'Settled payment amount does not match order total.',
            };
          }
          await finalizeConfirmedPayment({
            db,
            merchantOrderId,
            phonepeTransactionId: verifiedStatus.phonepeTransactionId,
            paymentMethodDetail: verifiedStatus.paymentMode,
            baseUrl,
            source: 'phonepe_v2_webhook_reverified',
            rawEvent: verifiedStatus.raw,
          });
          return { ok: true, statusCode: 200 };
        }
        return {
          ok: false,
          statusCode: 401,
          error: 'Webhook verification failed.',
        };
      }

      if (payload.state === 'COMPLETED') {
        if (
          typeof payload.amount === 'number' &&
          payload.amount !== existingPayment.amountPaise
        ) {
          await db.collection<PaymentDoc>('payments').updateOne(
            { merchantOrderId, status: { $in: ['INITIATED', 'PENDING'] } },
            {
              $set: {
                status: 'FAILED',
                failureReason: `Amount mismatch: expected ${existingPayment.amountPaise} paise, got ${payload.amount} paise.`,
                updatedAt: new Date(),
              },
              $push: {
                webhookEvents: {
                  receivedAt: new Date(),
                  source: 'phonepe_v2_webhook',
                  status: 'AMOUNT_MISMATCH',
                  raw: rawBody,
                },
              },
            }
          );
          return {
            ok: false,
            statusCode: 400,
            error: 'Settled payment amount does not match order total.',
          };
        }

        const firstDetail = payload.paymentDetails?.[0];
        await finalizeConfirmedPayment({
          db,
          merchantOrderId,
          phonepeTransactionId:
            firstDetail?.transactionId || payload.orderId || null,
          paymentMethodDetail: firstDetail?.paymentMode || 'PHONEPE_V2',
          baseUrl,
          source: 'phonepe_v2_webhook',
          rawEvent: rawBody,
        });
      } else if (payload.state === 'FAILED' || payload.state === 'EXPIRED') {
        const nextStatus = payload.state === 'EXPIRED' ? 'EXPIRED' : 'FAILED';
        await db.collection<PaymentDoc>('payments').updateOne(
          { merchantOrderId, status: { $in: ['INITIATED', 'PENDING'] } },
          {
            $set: {
              status: nextStatus,
              failureReason:
                nextStatus === 'EXPIRED'
                  ? 'Checkout session expired at PhonePe.'
                  : 'Payment failed in PhonePe v2 webhook.',
              updatedAt: new Date(),
            },
            $push: {
              webhookEvents: {
                receivedAt: new Date(),
                source: 'phonepe_v2_webhook',
                status: nextStatus,
                raw: rawBody,
              },
            },
          }
        );
      }

      return { ok: true, statusCode: 200 };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'Webhook rejected.' },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PhonePe webhook error:', err);
    return NextResponse.json(
      { error: 'Webhook processing error.' },
      { status: 500 }
    );
  }
}
