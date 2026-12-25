import { NextRequest, NextResponse } from 'next/server';
import {
  addPendingOrderToCookie,
  addTicketToSessionCookie,
  setSignedLeaderCookie,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { verifyRazorpayPaymentSignature } from '@/lib/razorpay';
import { finalizeConfirmedPayment } from '@/lib/registration-service';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl } from '@/lib/validation';
import { PaymentDoc } from '@/types/registration';

function safeRedirectUrl(baseUrl: string, path: string): URL {
  return new URL(path, `${baseUrl}/`);
}

function readFormValue(form: FormData, key: string): string {
  const val = form.get(key);
  return typeof val === 'string' ? val.trim() : '';
}

export async function POST(req: NextRequest) {
  const configuredBase = getBaseUrl(req);
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '') ||
    (req.nextUrl.protocol === 'https:' ? req.nextUrl.origin : configuredBase);
  const queryMerchantOrderId =
    req.nextUrl.searchParams.get('merchantOrderId')?.trim() || '';

  try {
    let orderId = '';
    let paymentId = '';
    let signature = '';
    let errorDesc = '';

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await req.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      orderId =
        typeof json.razorpay_order_id === 'string'
          ? json.razorpay_order_id.trim()
          : '';
      paymentId =
        typeof json.razorpay_payment_id === 'string'
          ? json.razorpay_payment_id.trim()
          : '';
      signature =
        typeof json.razorpay_signature === 'string'
          ? json.razorpay_signature.trim()
          : '';
    } else {
      const form = await req.formData();
      orderId = readFormValue(form, 'razorpay_order_id');
      paymentId = readFormValue(form, 'razorpay_payment_id');
      signature = readFormValue(form, 'razorpay_signature');
      errorDesc =
        readFormValue(form, 'error[description]') ||
        readFormValue(form, 'error[reason]');
    }

    // Never mutate DB state on unsigned failure callbacks — let /payment/status reconcile with Razorpay API
    if (!orderId || !paymentId || !signature) {
      const fallbackPath = queryMerchantOrderId
        ? `/payment/status?orderId=${encodeURIComponent(queryMerchantOrderId)}`
        : '/register';
      const redirectUrl = safeRedirectUrl(baseUrl, fallbackPath);
      if (errorDesc) {
        redirectUrl.searchParams.set('rzpError', errorDesc.slice(0, 180));
      }
      return NextResponse.redirect(redirectUrl, { status: 303 });
    }

    if (!process.env.MONGODB_URI) {
      const sigCheck = await verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature,
      });
      const dest = safeRedirectUrl(baseUrl, '/checkout');
      dest.searchParams.set(
        'status',
        sigCheck.ok && sigCheck.verified ? 'verified' : 'failed'
      );
      return NextResponse.redirect(dest, { status: 303 });
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const cfg = await getEffectiveIntegrations(db);
      const sigResult = await verifyRazorpayPaymentSignature(
        { orderId, paymentId, signature },
        { keyId: cfg.razorpayKeyId, keySecret: cfg.razorpayKeySecret }
      );

      if (!sigResult.ok || !sigResult.verified) {
        return {
          ok: false,
          merchantOrderId: queryMerchantOrderId,
          error: 'Payment signature verification failed.',
        };
      }

      const paymentDoc = queryMerchantOrderId
        ? await db
            .collection<PaymentDoc>('payments')
            .findOne({ merchantOrderId: queryMerchantOrderId })
        : await db
            .collection<PaymentDoc>('payments')
            .findOne({ razorpayOrderId: orderId });

      if (!paymentDoc || paymentDoc.razorpayOrderId !== orderId) {
        return {
          ok: false,
          merchantOrderId: queryMerchantOrderId,
          error: 'Order reference mismatch.',
        };
      }

      const finalized = await finalizeConfirmedPayment({
        db,
        merchantOrderId: paymentDoc.merchantOrderId,
        razorpayPaymentId: paymentId,
        paymentMethodDetail: 'RAZORPAY',
        baseUrl,
        source: 'razorpay_redirect_callback',
        rawEvent: {
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
        },
      });

      return {
        ok: finalized.ok,
        merchantOrderId: paymentDoc.merchantOrderId,
        ticketId: finalized.ticketId || null,
        teamCode: finalized.teamCode || null,
        grantLeader:
          paymentDoc.purpose === 'team_registration' ||
          paymentDoc.purpose === 'add_seats',
        error: finalized.error,
      };
    });

    const targetPath = result.merchantOrderId
      ? `/payment/status?orderId=${encodeURIComponent(result.merchantOrderId)}`
      : '/register';
    const redirectUrl = safeRedirectUrl(baseUrl, targetPath);
    if (!result.ok && result.error) {
      redirectUrl.searchParams.set('rzpError', result.error.slice(0, 180));
    }

    const res = NextResponse.redirect(redirectUrl, { status: 303 });

    // Only grant ownership/session cookies after HMAC-SHA256 verification and order matching succeed
    if (result.ok && result.merchantOrderId) {
      await withMongoDb(getDatabaseName(), async (db) => {
        await addPendingOrderToCookie(req, res, db, result.merchantOrderId!);
        if (result.ticketId) {
          await addTicketToSessionCookie(req, res, db, result.ticketId);
        }
        if (result.grantLeader && result.teamCode) {
          await setSignedLeaderCookie(req, res, db, result.teamCode);
        }
      });
    }

    return res;
  } catch (err) {
    console.error('Razorpay redirect callback error:', err);
    const dest = safeRedirectUrl(
      baseUrl,
      queryMerchantOrderId
        ? `/payment/status?orderId=${encodeURIComponent(queryMerchantOrderId)}`
        : '/register'
    );
    dest.searchParams.set(
      'rzpError',
      'Unable to process Razorpay callback right now.'
    );
    return NextResponse.redirect(dest, { status: 303 });
  }
}
