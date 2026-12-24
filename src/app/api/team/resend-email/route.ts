import { NextRequest, NextResponse } from 'next/server';
import { constantTimeEqual } from '@/lib/crypto-utils';
import { sendConfirmationTicketEmail } from '@/lib/email';
import { getVerifiedLeaderSessionTeam } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getEffectiveIntegrations } from '@/lib/settings';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getBaseUrl } from '@/lib/validation';
import { ParticipantDoc, TeamDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      teamCode?: string;
      key?: string;
      ticketId?: string;
    };

    const teamCode = body.teamCode?.trim().toUpperCase() || '';
    const key = body.key?.trim() || null;
    const ticketId = body.ticketId?.trim();

    if (!ticketId) {
      return NextResponse.json(
        { error: 'Ticket ID is required.' },
        { status: 400 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'team_resend_email',
        identifier: clientIp,
        max: 12,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          ok: false,
          statusCode: 429,
          retryAfter: rate.retryAfterSec,
        };
      }

      const cookieTeam = await getVerifiedLeaderSessionTeam(req, db);
      const effectiveCode = teamCode || cookieTeam || '';
      if (!effectiveCode) {
        return {
          ok: false,
          statusCode: 401,
          error: 'Unauthorized team access.',
        };
      }

      const team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode: effectiveCode, status: 'confirmed' });
      const cookieOk = cookieTeam === effectiveCode;
      const keyOk = Boolean(
        team && key && constantTimeEqual(team.leaderAccessToken, key)
      );
      if (!team || (!cookieOk && !keyOk)) {
        return {
          ok: false,
          statusCode: 401,
          error: 'Unauthorized team access.',
        };
      }

      const participant = await db
        .collection<ParticipantDoc>('participants')
        .findOne({ teamCode: team.teamCode, ticketId });
      if (!participant) {
        return {
          ok: false,
          statusCode: 404,
          error: 'Participant ticket not found.',
        };
      }

      const cfg = await getEffectiveIntegrations(db);
      const seatLabelPrice =
        team.paidSeats > 0 && team.totalPaidAmountInr > 0
          ? Math.max(1, Math.round(team.totalPaidAmountInr / team.paidSeats))
          : cfg.ticketPriceInr;

      const dispatch = await sendConfirmationTicketEmail({
        db,
        participant,
        team,
        baseUrl,
        amountPaidLabel:
          participant.paymentStatus === 'covered_by_leader'
            ? `₹${seatLabelPrice} Seat Pre-Paid by Team Leader`
            : `₹${participant.ticketAmountInr} Paid via Razorpay`,
        paymentRef: participant.paymentOrderId,
      });

      return { ok: true, statusCode: 200, dispatch };
    });

    if (
      result.statusCode === 429 &&
      'retryAfter' in result &&
      result.retryAfter
    ) {
      return rateLimitExceededResponse(result.retryAfter);
    }

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({ ok: true, dispatch: result.dispatch });
  } catch (err) {
    console.error('Resend ticket email error:', err);
    return NextResponse.json(
      { error: 'Unable to resend ticket email.' },
      { status: 500 }
    );
  }
}
