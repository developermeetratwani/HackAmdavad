import { NextRequest, NextResponse } from 'next/server';
import { createSignedSessionToken } from '@/lib/crypto-utils';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getSigningSecret } from '@/lib/settings';

const TOKEN_TTL_SECONDS = 60 * 60; // 1 hour

/**
 * Anonymous, strictly read-only agent registration endpoint per Auth.md.
 * Issues a short-lived HMAC-SHA256 signed Bearer token scoped only to
 * public read-only event metadata ("read:event"). Never creates database
 * accounts, sends email, or grants admin/volunteer/payment/PII access.
 */
export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Service temporarily unavailable.' },
        { status: 503 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      identity_type?: string;
      agent_name?: string;
    };

    const identityType = body.identity_type?.trim() || 'anonymous';
    if (identityType !== 'anonymous') {
      return NextResponse.json(
        {
          error:
            'Only identity_type "anonymous" is supported for automated agent registration. Human roles use browser cookie sessions.',
        },
        { status: 400 }
      );
    }

    const agentName = (body.agent_name?.trim() || 'unnamed-agent')
      .replace(/[^\w.\- ]/g, '')
      .slice(0, 64);
    const clientIp = getClientIp(req);

    const out = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'agent_auth',
        identifier: clientIp,
        max: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          kind: 'rate_limited' as const,
          retryAfter: rate.retryAfterSec,
        };
      }

      const secret = await getSigningSecret(db);
      const token = await createSignedSessionToken(
        secret,
        {
          role: 'agent',
          identity_type: 'anonymous',
          agent_name: agentName,
          scope: 'read:event',
        },
        TOKEN_TTL_SECONDS
      );
      return { kind: 'ok' as const, token };
    });

    if (out.kind === 'rate_limited') {
      return rateLimitExceededResponse(out.retryAfter);
    }

    return NextResponse.json(
      {
        token_type: 'Bearer',
        access_token: out.token,
        expires_in: TOKEN_TTL_SECONDS,
        scope: 'read:event',
        identity_type: 'anonymous',
        resource: 'https://amdavadhacks.com',
      },
      {
        status: 201,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (err) {
    console.error('Agent auth POST error:', err);
    return NextResponse.json(
      { error: 'Unable to issue anonymous agent token.' },
      { status: 500 }
    );
  }
}
