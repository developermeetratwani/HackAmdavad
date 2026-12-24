import { NextRequest, NextResponse } from 'next/server';
import { verifyQrTicket } from '@/lib/crypto-utils';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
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

    const clientIp = getClientIp(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'qr_verify',
        identifier: clientIp,
        max: 60,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          rateLimited: rate.retryAfterSec,
        } as const;
      }

      const participant = await db
        .collection<ParticipantDoc>('participants')
        .findOne({ ticketId });
      if (!participant) {
        return { valid: false, reason: 'Ticket ID does not exist.' } as const;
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
        } as const;
      }

      if (participant.paymentStatus === 'refunded') {
        return {
          valid: false,
          reason:
            'This ticket was refunded via Razorpay and is no longer valid for entry.',
          refunded: true,
        } as const;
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
      } as const;
    });

    if ('rateLimited' in result && typeof result.rateLimited === 'number') {
      return rateLimitExceededResponse(result.rateLimited);
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('QR verify error:', err);
    return NextResponse.json(
      { valid: false, error: 'Unable to verify ticket.' },
      { status: 500 }
    );
  }
}
