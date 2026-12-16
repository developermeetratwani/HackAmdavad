import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { sendAdminTestEmail } from '@/lib/email';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getPhonePeV2AccessToken } from '@/lib/phonepe';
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
      action?: 'test_phonepe' | 'test_email';
      testEmail?: string;
    };

    const baseUrl = getBaseUrl(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const cfg = await getEffectiveIntegrations(db);

      if (body.action === 'test_phonepe') {
        if (cfg.phonepeMode === 'simulator') {
          return {
            ok: true,
            status: 200,
            message:
              'PhonePe Sandbox Simulator mode is active and ready. Switch to PhonePe v2 or v1 once you have your keys.',
          };
        }

        if (cfg.phonepeMode === 'phonepe_v2') {
          const token = await getPhonePeV2AccessToken(cfg);
          if (!token.ok) {
            return {
              ok: false,
              status: 400,
              error: `PhonePe v2 OAuth check failed: ${token.error}`,
            };
          }
          return {
            ok: true,
            status: 200,
            message: `PhonePe Standard Checkout v2 (${cfg.phonepeEnv}) OAuth token acquired successfully!`,
          };
        }

        if (!cfg.phonepeMerchantId || !cfg.phonepeSaltKey) {
          return {
            ok: false,
            status: 400,
            error:
              'PhonePe v1 Merchant ID and Salt Key are required for v1 mode.',
          };
        }

        return {
          ok: true,
          status: 200,
          message: `PhonePe PG v1 (${cfg.phonepeEnv}) Merchant ID ${cfg.phonepeMerchantId} & Salt Key are configured.`,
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
