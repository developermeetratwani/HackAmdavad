import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { sendAdminTestEmail } from '@/lib/email';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { testRazorpayConnection } from '@/lib/razorpay';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      action?: 'test_razorpay' | 'test_email';
      testEmail?: string;
    };

    const baseUrl = getBaseUrl(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const cfg = await getEffectiveIntegrations(db);

      if (body.action === 'test_razorpay') {
        const check = await testRazorpayConnection({
          keyId: cfg.razorpayKeyId,
          keySecret: cfg.razorpayKeySecret,
        });
        if (!check.ok) {
          return {
            ok: false,
            status: 400,
            error: `Razorpay connection check failed: ${check.error}`,
          };
        }
        return {
          ok: true,
          status: 200,
          message: `Razorpay (${check.env.toUpperCase()} mode) credentials verified successfully!`,
        };
      }

      if (body.action === 'test_email') {
        const to = body.testEmail?.trim().toLowerCase();
        if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
          return {
            ok: false,
            status: 400,
            error: 'Please enter a valid recipient email for the test email.',
          };
        }

        const dispatch = await sendAdminTestEmail(db, to, baseUrl);
        if (dispatch.status === 'failed') {
          return {
            ok: false,
            status: 400,
            error: `Email delivery failed (${dispatch.provider}): ${dispatch.error}`,
          };
        }

        return {
          ok: true,
          status: 200,
          dispatch,
          message:
            dispatch.status === 'sent'
              ? `Test email delivered to ${to} via ${dispatch.provider}!`
              : `Email keys are not active yet — test email saved to the Email Preview Vault below.`,
        };
      }

      return { ok: false, status: 400, error: 'Unknown test action.' };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('Admin settings test error:', err);
    return NextResponse.json(
      { error: 'Unable to run integration check.' },
      { status: 500 }
    );
  }
}
