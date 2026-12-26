import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_JWT_COOKIE_NAME,
  getVerifiedUserEmail,
  REFRESH_TOKEN_COOKIE_NAME,
  refreshUserSessionCookies,
} from '@/lib/leader-auth';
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

    const cookieJar = NextResponse.json({ ok: true });
    let refreshedCookies = false;

    const payload = await withMongoDb(getDatabaseName(), async (db) => {
      const [verifiedEmail, cfg] = await Promise.all([
        getVerifiedUserEmail(req, db),
        getEffectiveIntegrations(db),
      ]);
      let email = verifiedEmail;

      // Silently rotate access JWT if expired/missing while refresh cookie is valid
      if (
        !req.cookies.get(ACCESS_JWT_COOKIE_NAME)?.value &&
        req.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value
      ) {
        const refreshed = await refreshUserSessionCookies(req, cookieJar, db);
        if (refreshed) {
          email = refreshed.email;
          refreshedCookies = true;
        }
      }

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

      const hasConfirmedTeam = Boolean(
        resolvedTeam && resolvedTeam.status === 'confirmed'
      );
      const validParticipant =
        participant &&
        hasConfirmedTeam &&
        resolvedTeam &&
        participant.teamCode === resolvedTeam.teamCode
          ? participant
          : null;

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
          hasTeam: hasConfirmedTeam,
          isLeader: Boolean(leaderTeam && leaderTeam.status === 'confirmed'),
          teamCode: hasConfirmedTeam ? resolvedTeam?.teamCode || null : null,
          teamName: hasConfirmedTeam ? resolvedTeam?.teamName || null : null,
          teamStatus: hasConfirmedTeam ? resolvedTeam?.status || null : null,
          trackTitle: hasConfirmedTeam
            ? resolvedTeam?.trackTitle || null
            : null,
          claimedSeats: hasConfirmedTeam ? resolvedTeam?.claimedSeats || 0 : 0,
          paidSeats: hasConfirmedTeam ? resolvedTeam?.paidSeats || 0 : 0,
          maxTeamSize: resolvedTeam?.maxTeamSize || 4,
          totalPaidAmountInr: hasConfirmedTeam
            ? resolvedTeam?.totalPaidAmountInr || 0
            : 0,
          hasPaid:
            hasConfirmedTeam &&
            (Boolean(
              validParticipant &&
              (validParticipant.paymentStatus === 'paid' ||
                validParticipant.paymentStatus === 'covered_by_leader')
            ) ||
              Boolean(resolvedTeam && resolvedTeam.paidSeats > 0)),
          ticketId: validParticipant?.ticketId || null,
          paymentStatus: validParticipant?.paymentStatus || null,
          projectSubmitted: Boolean(
            hasConfirmedTeam && resolvedTeam?.projectTitle?.trim()
          ),
          projectTitle: hasConfirmedTeam
            ? resolvedTeam?.projectTitle || ''
            : '',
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

    const res = NextResponse.json(payload);
    if (refreshedCookies) {
      cookieJar.cookies.getAll().forEach((c) => res.cookies.set(c));
    }
    return res;
  } catch (err) {
    console.error('Auth me error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to verify session.' },
      { status: 500 }
    );
  }
}
