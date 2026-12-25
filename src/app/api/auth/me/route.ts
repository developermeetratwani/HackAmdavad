import { NextRequest, NextResponse } from 'next/server';
import { getVerifiedUserEmail } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getEffectiveIntegrations } from '@/lib/settings';
import {
  ParticipantDoc,
  TeamDoc,
  UserAccountDoc,
  VolunteerDoc,
} from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { ok: false, authenticated: false, error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const payload = await withMongoDb(getDatabaseName(), async (db) => {
      const [email, cfg] = await Promise.all([
        getVerifiedUserEmail(req, db),
        getEffectiveIntegrations(db),
      ]);

      const eventMeta = {
        eventDatesText: cfg.eventDatesText,
        venueText: cfg.venueText,
        registrationOpen: cfg.registrationOpen,
        ticketPriceInr: cfg.ticketPriceInr,
        eventStartIso: process.env.NEXT_PUBLIC_EVENT_START_ISO?.trim() || null,
      };

      if (!email) {
        return { ok: true, authenticated: false, eventMeta };
      }

      const [user, leaderTeam, participant, volunteer] = await Promise.all([
        db
          .collection<UserAccountDoc>('users')
          .findOne({ email }, { projection: { passwordHash: 0 } }),
        db
          .collection<TeamDoc>('teams')
          .findOne({ 'leader.email': email }, { sort: { createdAt: -1 } }),
        db
          .collection<ParticipantDoc>('participants')
          .findOne({ email }, { sort: { createdAt: -1 } }),
        db.collection<VolunteerDoc>('volunteers').findOne(
          { email },
          {
            projection: {
              code: 1,
              active: 1,
              approvalStatus: 1,
            },
            sort: { active: -1, updatedAt: -1 },
          }
        ),
      ]);

      if (!user) {
        return { ok: true, authenticated: false, eventMeta };
      }

      const teamCode = leaderTeam?.teamCode || participant?.teamCode || null;
      const resolvedTeam =
        leaderTeam ||
        (teamCode
          ? await db.collection<TeamDoc>('teams').findOne({ teamCode })
          : null);

      return {
        ok: true,
        authenticated: true,
        eventMeta,
        user: {
          email: user.email,
          name: user.name,
          phone: user.phone || '',
          organization: user.organization || '',
          profileType: user.profileType || 'college',
          createdAt: user.createdAt,
        },
        registration: {
          hasTeam: Boolean(resolvedTeam),
          isLeader: Boolean(leaderTeam),
          teamCode: resolvedTeam?.teamCode || null,
          teamName: resolvedTeam?.teamName || null,
          teamStatus: resolvedTeam?.status || null,
          trackTitle: resolvedTeam?.trackTitle || null,
          claimedSeats: resolvedTeam?.claimedSeats || 0,
          paidSeats: resolvedTeam?.paidSeats || 0,
          maxTeamSize: resolvedTeam?.maxTeamSize || 4,
          totalPaidAmountInr: resolvedTeam?.totalPaidAmountInr || 0,
          hasPaid:
            Boolean(participant && participant.paymentStatus === 'paid') ||
            Boolean(
              participant && participant.paymentStatus === 'covered_by_leader'
            ) ||
            Boolean(
              resolvedTeam &&
              resolvedTeam.paidSeats > 0 &&
              resolvedTeam.status === 'confirmed'
            ),
          ticketId: participant?.ticketId || null,
          paymentStatus: participant?.paymentStatus || null,
          projectSubmitted: Boolean(resolvedTeam?.projectTitle?.trim()),
          projectTitle: resolvedTeam?.projectTitle || '',
        },
        volunteer: volunteer
          ? {
              code: volunteer.code,
              active: Boolean(volunteer.active),
              approvalStatus:
                volunteer.approvalStatus ||
                (volunteer.active ? 'approved' : 'pending'),
            }
          : null,
      };
    });

    return NextResponse.json(payload);
  } catch (err) {
    console.error('Auth me error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to verify session.' },
      { status: 500 }
    );
  }
}
