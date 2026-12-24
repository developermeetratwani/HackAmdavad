import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { sendConfirmationTicketEmail } from '@/lib/email';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getEffectiveIntegrations } from '@/lib/settings';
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

    const body = (await req.json()) as { ticketId?: string };
    const ticketId = body.ticketId?.trim().toUpperCase();
    if (!ticketId) {
      return NextResponse.json(
        { error: 'Ticket ID is required.' },
        { status: 400 }
      );
    }

    const baseUrl = getBaseUrl(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const participant = await db
        .collection<ParticipantDoc>('participants')
        .findOne({ ticketId });
      if (!participant) {
        return { ok: false, status: 404, error: 'Ticket not found.' };
      }

      const team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode: participant.teamCode });
      if (!team) {
        return { ok: false, status: 404, error: 'Team not found.' };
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

      return { ok: true, status: 200, dispatch };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ ok: true, dispatch: result.dispatch });
  } catch (err) {
    console.error('Admin resend email error:', err);
    return NextResponse.json(
      { error: 'Unable to resend ticket email.' },
      { status: 500 }
    );
  }
}
