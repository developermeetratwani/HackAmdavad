import { NextRequest, NextResponse } from 'next/server';
import { isPendingOrderOwner } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { finalizeConfirmedPayment } from '@/lib/registration-service';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl } from '@/lib/validation';
import { PaymentDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database connection not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      merchantOrderId?: string;
      outcome?: 'COMPLETED' | 'FAILED' | 'PENDING';
      methodDetail?: string;
    };

    const merchantOrderId = body.merchantOrderId?.trim();
    const outcome = body.outcome;
    const methodDetail = body.methodDetail?.trim() || 'SIMULATOR_UPI';

    if (
      !merchantOrderId ||
      !outcome ||
      !['COMPLETED', 'FAILED', 'PENDING'].includes(outcome)
    ) {
      return NextResponse.json(
        { error: 'Invalid sandbox completion request.' },
        { status: 400 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const cfg = await getEffectiveIntegrations(db);
      if (cfg.phonepeMode !== 'simulator') {
        return {
          ok: false,
          statusCode: 403,
          error:
            'Sandbox simulator endpoint is disabled while live PhonePe gateway mode is active.',
        };
      }

      const ownerOk = await isPendingOrderOwner(req, db, merchantOrderId);
      if (!ownerOk) {
        return {
          ok: false,
          statusCode: 403,
          error:
            'Checkout session mismatch. Please complete payment from the browser that initiated registration.',
        };
      }

      const payment = await db
        .collection<PaymentDoc>('payments')
        .findOne({ merchantOrderId });

      if (!payment) {
        return {
          ok: false,
          statusCode: 404,
          error: 'Payment order not found.',
        };
      }
      if (payment.providerMode !== 'simulator') {
        return {
          ok: false,
          statusCode: 403,
          error:
            'Sandbox simulator endpoint cannot settle live PhonePe orders.',
        };
      }

      if (outcome === 'COMPLETED') {
        const simTxnId = `SIM_PP_${Date.now().toString(36).toUpperCase()}`;
        const finalized = await finalizeConfirmedPayment({
          db,
          merchantOrderId,
          phonepeTransactionId: simTxnId,
          paymentMethodDetail: methodDetail,
          baseUrl,
          source: 'sandbox_simulator',
          rawEvent: { outcome, methodDetail },
        });
        return {
          ok: finalized.ok,
          statusCode: finalized.ok ? 200 : 409,
          status: finalized.ok ? 'COMPLETED' : 'FAILED',
          redirectTo: `/payment/status?orderId=${encodeURIComponent(merchantOrderId)}`,
          error: finalized.error,
        };
      }

      if (outcome === 'FAILED') {
        await db.collection<PaymentDoc>('payments').updateOne(
          { merchantOrderId, status: { $in: ['INITIATED', 'PENDING'] } },
          {
            $set: {
              status: 'FAILED',
              paymentMethodDetail: methodDetail,
              failureReason:
                'Simulated PhonePe payment failure / user cancelled.',
              updatedAt: new Date(),
            },
            $push: {
              webhookEvents: {
                receivedAt: new Date(),
                source: 'sandbox_simulator',
                status: 'FAILED',
                raw: { outcome, methodDetail },
              },
            },
          }
        );
        return {
          ok: true,
          statusCode: 200,
          status: 'FAILED',
          redirectTo: `/payment/status?orderId=${encodeURIComponent(merchantOrderId)}`,
        };
      }

      await db.collection<PaymentDoc>('payments').updateOne(
        { merchantOrderId, status: 'INITIATED' },
        {
          $set: {
            status: 'PENDING',
            paymentMethodDetail: methodDetail,
            updatedAt: new Date(),
          },
        }
      );

      return {
        ok: true,
        statusCode: 200,
        status: 'PENDING',
        redirectTo: `/payment/status?orderId=${encodeURIComponent(merchantOrderId)}`,
      };
    });

    if (!result.ok && result.statusCode !== 200) {
      return NextResponse.json(
        { error: result.error || 'Simulator action failed.' },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('Sandbox payment error:', err);
    return NextResponse.json(
      { error: 'Unable to complete simulated payment.' },
      { status: 500 }
    );
  }
}
