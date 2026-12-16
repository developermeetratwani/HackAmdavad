import { NextRequest, NextResponse } from 'next/server';
import { verifyQrTicket } from '@/lib/crypto-utils';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getSigningSecret } from '@/lib/settings';
import { ParticipantDoc, TeamDoc } from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const ticketId = req.nextUrl.searchParams
      .get('ticket')
      ?.trim()
      .toUpperCase();
    const sig = req.nextUrl.searchParams.get('sig')?.trim();

    if (!ticketId || !sig) {
      return NextResponse.json(
        { valid: false, error: 'Ticket ID and QR signature are required.' },
        { status: 400 }
      );
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const participant = await db
        .collection<ParticipantDoc>('participants')
        .findOne({ ticketId });
      if (!participant) {
        return { valid: false, reason: 'Ticket ID does not exist.' };
      }

      const secret = await getSigningSecret(db);
      const signatureValid = await verifyQrTicket(
        secret,
        participant.ticketId,
        participant.teamCode,
        sig
      );

      if (!signatureValid) {
        return {
          valid: false,
          reason: 'QR signature mismatch — possible tampered pass.',
        };
      }

      const team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode: participant.teamCode });

      return {
        valid: true,
        ticket: {
          ticketId: participant.ticketId,
          fullName: participant.fullName,
          organization: participant.organization,
          role: participant.role,
          teamCode: participant.teamCode,
          teamName: participant.teamName,
          trackTitle: team?.trackTitle || 'General',
          tshirtSize: participant.tshirtSize,
          dietaryPreference: participant.dietaryPreference,
          paymentStatus: participant.paymentStatus,
          checkedIn: participant.checkedIn,
          checkedInAt: participant.checkedInAt || null,
        },
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('QR verify error:', err);
    return NextResponse.json(
      { valid: false, error: 'Unable to verify ticket.' },
      { status: 500 }
    );
  }
}
