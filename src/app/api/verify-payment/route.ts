import { NextRequest, NextResponse } from 'next/server';
import {
  addTicketToSessionCookie,
  setSignedLeaderCookie,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { verifyRazorpayPaymentSignature } from '@/lib/razorpay';
import { finalizeConfirmedPayment } from '@/lib/registration-service';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl, safeReadJson } from '@/lib/validation';
import { PaymentDoc } from '@/types/registration';

interface VerifyPaymentRequestBody {
  razorpay_order_id?: unknown;
  razorpay_payment_id?: unknown;
  razorpay_signature?: unknown;
  merchantOrderId?: unknown;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(req: NextRequest) {
  const body = await safeReadJson<VerifyPaymentRequestBody>(req);
  if (!body) {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const orderId = readString(body.razorpay_order_id);
  const paymentId = readString(body.razorpay_payment_id);
  const signature = readString(body.razorpay_signature);
  const merchantOrderId = readString(body.merchantOrderId);

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json(
      {
        verified: false,
        error:
          'Missing required fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature are all required.',
      },
      { status: 400 }
    );
  }

  if (!/^[a-fA-F0-9]{64}$/.test(signature)) {
    return NextResponse.json(
      {
        verified: false,
        error: 'Malformed payment signature.',
      },
      { status: 400 }
    );
  }

  try {
    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);

    if (!process.env.MONGODB_URI) {
      const result = await verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature,
      });

      if (!result.ok) {
        return NextResponse.json(
          { verified: false, error: result.error },
          { status: result.statusCode }
        );
      }

      if (!result.verified) {
        return NextResponse.json(
          {
            verified: false,
            error:
              'Payment signature mismatch. Payment was not marked as paid.',
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          verified: true,
          order_id: orderId,
          payment_id: paymentId,
          message: 'Payment verified successfully.',
        },
        { status: 200 }
      );
    }

    const outcome = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'verify_payment',
        identifier: clientIp,
        max: 25,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          statusCode: 429,
          retryAfter: rate.retryAfterSec,
          body: { verified: false, error: 'Too many requests.' },
        };
      }

      const cfg = await getEffectiveIntegrations(db);
      const sigResult = await verifyRazorpayPaymentSignature(
        { orderId, paymentId, signature },
        { keyId: cfg.razorpayKeyId, keySecret: cfg.razorpayKeySecret }
      );

      if (!sigResult.ok) {
        return {
          statusCode: sigResult.statusCode,
          body: { verified: false, error: sigResult.error },
        };
      }

      if (!sigResult.verified) {
        return {
          statusCode: 400,
          body: {
            verified: false,
            error:
              'Payment signature mismatch. Payment was not marked as paid.',
          },
        };
      }

      // Check if this Razorpay order corresponds to a persisted registration/join/seat order
      const paymentDoc = merchantOrderId
        ? await db.collection<PaymentDoc>('payments').findOne({
            merchantOrderId,
          })
        : await db.collection<PaymentDoc>('payments').findOne({
            razorpayOrderId: orderId,
          });

      if (!paymentDoc) {
        if (merchantOrderId) {
          return {
            statusCode: 404,
            body: {
              verified: false,
              error: 'Associated payment order was not found.',
            },
          };
        }
        return {
          statusCode: 200,
          body: {
            verified: true,
            order_id: orderId,
            payment_id: paymentId,
            message: 'Payment verified successfully.',
          },
        };
      }

      // Prevent substituting a cheaper Razorpay order ID to settle a different registration order
      if (paymentDoc.razorpayOrderId !== orderId) {
        return {
          statusCode: 400,
          body: {
            verified: false,
            error: 'Razorpay order ID does not match the registration order.',
          },
        };
      }

      const finalized = await finalizeConfirmedPayment({
        db,
        merchantOrderId: paymentDoc.merchantOrderId,
        razorpayPaymentId: paymentId,
        paymentMethodDetail: 'RAZORPAY',
        baseUrl,
        source: 'razorpay_checkout_verify',
        rawEvent: {
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
        },
      });

      if (!finalized.ok) {
        return {
          statusCode: 409,
          body: {
            verified: false,
            order_id: orderId,
            payment_id: paymentId,
            merchantOrderId: paymentDoc.merchantOrderId,
            error:
              finalized.error ||
              'Payment verified, but order finalization failed. Contact organizers with your Payment ID.',
          },
        };
      }

      return {
        statusCode: 200,
        body: {
          verified: true,
          order_id: orderId,
          payment_id: paymentId,
          merchantOrderId: paymentDoc.merchantOrderId,
          ticketId: finalized.ticketId || null,
          teamCode: finalized.teamCode || null,
          purpose: paymentDoc.purpose,
          redirectUrl: `/payment/status?orderId=${encodeURIComponent(paymentDoc.merchantOrderId)}`,
          message: 'Payment verified successfully.',
        },
        setCookies: {
          ticketId: finalized.ticketId || null,
          teamCode: finalized.teamCode || null,
          grantLeader:
            paymentDoc.purpose === 'team_registration' ||
            paymentDoc.purpose === 'add_seats',
        },
      };
    });

    if (
      outcome.statusCode === 429 &&
      'retryAfter' in outcome &&
      typeof outcome.retryAfter === 'number'
    ) {
      return rateLimitExceededResponse(outcome.retryAfter);
    }

    const res = NextResponse.json(outcome.body, { status: outcome.statusCode });

    if ('setCookies' in outcome && outcome.setCookies) {
      const { ticketId, teamCode, grantLeader } = outcome.setCookies;
      await withMongoDb(getDatabaseName(), async (db) => {
        if (ticketId) {
          await addTicketToSessionCookie(req, res, db, ticketId);
        }
        if (grantLeader && teamCode) {
          await setSignedLeaderCookie(req, res, db, teamCode);
        }
      });
    }

    return res;
  } catch (err) {
    console.error('Razorpay verify-payment error:', err);
    return NextResponse.json(
      { verified: false, error: 'Unable to verify payment signature.' },
      { status: 500 }
    );
  }
}
