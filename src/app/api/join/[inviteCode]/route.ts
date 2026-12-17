import { NextRequest, NextResponse } from 'next/server';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getEffectiveIntegrations } from '@/lib/settings';
import {
  computeVolunteerPricing,
  findActiveVolunteerByCode,
} from '@/lib/volunteers';
import { ParticipantDoc, TeamDoc } from '@/types/registration';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ inviteCode: string }> }
) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const { inviteCode } = await context.params;
    const rawCode = inviteCode?.trim();
    if (!rawCode || rawCode.length < 10) {
      return NextResponse.json(
        { error: 'Valid invite link code is required.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const result = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'join_lookup',
        identifier: clientIp,
        max: 30,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return { rateLimited: rate.retryAfterSec } as const;
      }

      // Only resolve high-entropy inviteToken so short team codes cannot be enumerated
      const team = await db.collection<TeamDoc>('teams').findOne({
        status: 'confirmed',
        inviteToken: rawCode,
      });

      if (!team) {
        return { notFound: true } as const;
      }

      const cfg = await getEffectiveIntegrations(db);
      const volunteer = team.referralCode
        ? await findActiveVolunteerByCode(db, team.referralCode)
        : null;
      const pricing = computeVolunteerPricing({
        baseUnitPriceInr: cfg.ticketPriceInr,
        seats: 1,
        volunteer,
      });
      const members = await db
        .collection<ParticipantDoc>('participants')
        .find(
          { teamCode: team.teamCode },
          {
            projection: {
              fullName: 1,
              role: 1,
              seatNumber: 1,
              organization: 1,
              degreeOrRole: 1,
            },
          }
        )
        .sort({ seatNumber: 1 })
        .toArray();

      const prepaidSlotsAvailable = Math.max(
        0,
        team.paidSeats - team.claimedSeats
      );
      const remainingSlots = Math.max(0, team.maxTeamSize - team.claimedSeats);

      return {
        payload: {
          ok: true,
          team: {
            teamCode: team.teamCode,
            inviteToken: team.inviteToken,
            teamName: team.teamName,
            trackId: team.trackId,
            trackTitle: team.trackTitle,
            leaderName: team.leader.name,
            leaderOrganization: team.leader.organization,
            maxTeamSize: team.maxTeamSize,
            paidSeats: team.paidSeats,
            claimedSeats: team.claimedSeats,
            prepaidSlotsAvailable,
            remainingSlots,
            allowSelfPayJoin: team.allowSelfPayJoin,
            ticketPriceInr: pricing.finalUnitPriceInr,
            baseTicketPriceInr: cfg.ticketPriceInr,
            discountPerSeatInr: pricing.discountPerSeatInr,
            referralCode: pricing.code,
            registrationOpen: cfg.registrationOpen,
            members: members.map((m) => ({
              fullName: m.fullName,
              role: m.role,
              seatNumber: m.seatNumber,
              organization: m.organization,
              degreeOrRole: m.degreeOrRole,
            })),
          },
        },
      } as const;
    });

    if ('rateLimited' in result && result.rateLimited) {
      return rateLimitExceededResponse(result.rateLimited);
    }

    if ('notFound' in result) {
      return NextResponse.json(
        { error: 'Team invite not found or expired.' },
        { status: 404 }
      );
    }

    return NextResponse.json(result.payload);
  } catch (err) {
    console.error('Join lookup error:', err);
    return NextResponse.json(
      { error: 'Unable to verify invite link.' },
      { status: 500 }
    );
  }
}
