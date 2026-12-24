import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { verifyQrTicket } from '@/lib/crypto-utils';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getSigningSecret } from '@/lib/settings';
import { safeReadJson } from '@/lib/validation';
import { ParticipantDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      ticketId?: string;
      qrSignature?: string;
      checkedIn?: boolean;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const ticketId = body.ticketId?.trim().toUpperCase();
    const qrSignature = body.qrSignature?.trim();
    if (!ticketId) {
      return NextResponse.json(
        { error: 'Ticket ID is required.' },
        { status: 400 }
      );
    }

    const res = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const existing = await db
        .collection<ParticipantDoc>('participants')
        .findOne({ ticketId });
      if (!existing) {
        return { ok: false, status: 404, error: 'Ticket ID not found.' };
      }

      if (qrSignature) {
        const secret = await getSigningSecret(db);
        const validSig = await verifyQrTicket(
          secret,
          existing.ticketId,
          existing.teamCode,
          qrSignature
        );
        if (!validSig) {
          return {
            ok: false,
            status: 400,
            error: 'QR signature mismatch — possible tampered pass.',
          };
        }
      }

      const nextCheckedIn =
        typeof body.checkedIn === 'boolean' ? body.checkedIn : true;

      if (nextCheckedIn && existing.paymentStatus === 'refunded') {
        return {
          ok: false,
          status: 409,
          error:
            'Cannot check in — this ticket has been refunded via Razorpay.',
        };
      }

      const updated = await db
        .collection<ParticipantDoc>('participants')
        .findOneAndUpdate(
          { ticketId },
          {
            $set: {
              checkedIn: nextCheckedIn,
              checkedInAt: nextCheckedIn ? new Date() : null,
              checkedInBy: nextCheckedIn
                ? qrSignature
                  ? 'qr_scanner'
                  : 'admin_console'
                : null,
              updatedAt: new Date(),
            },
          },
          { returnDocument: 'after' }
        );

      if (!updated) {
        return { ok: false, status: 404, error: 'Ticket ID not found.' };
      }

      return {
        ok: true,
        status: 200,
        ticketId: updated.ticketId,
        checkedIn: updated.checkedIn,
        checkedInAt: updated.checkedInAt,
      };
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json(res);
  } catch (err) {
    console.error('Admin checkin error:', err);
    return NextResponse.json(
      { error: 'Unable to update check-in status.' },
      { status: 500 }
    );
  }
}
