import { NextRequest, NextResponse } from 'next/server';
import { tracksConfig } from '@/config/tracks';
import { constantTimeEqual, generateSecureToken } from '@/lib/crypto-utils';
import { buildWhatsAppInviteUrl } from '@/lib/email';
import {
  getVerifiedLeaderSessionTeam,
  getVerifiedUserEmail,
  isHttpsRequest,
  LEADER_COOKIE_NAME,
  setSignedLeaderCookie,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl, safeReadJson } from '@/lib/validation';
import {
  computeVolunteerPricing,
  findActiveVolunteerByCode,
} from '@/lib/volunteers';
import { ParticipantDoc, PaymentDoc, TeamDoc } from '@/types/registration';

async function loadAuthorizedTeam(
  req: NextRequest,
  teamCode: string,
  key: string | null
) {
  return withMongoDb(getDatabaseName(), async (db) => {
    const [cookieTeam, userEmail] = await Promise.all([
      getVerifiedLeaderSessionTeam(req, db),
      getVerifiedUserEmail(req, db),
    ]);
    let normalizedCode = (teamCode || cookieTeam || '').toUpperCase();
    let team: TeamDoc | null = null;

    if (normalizedCode) {
      team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode: normalizedCode, status: 'confirmed' });
    } else if (userEmail) {
      team = await db
        .collection<TeamDoc>('teams')
        .findOne(
          { 'leader.email': userEmail, status: 'confirmed' },
          { sort: { createdAt: -1 } }
        );
      normalizedCode = team?.teamCode || '';
    }
    if (!team || !normalizedCode) return null;

    const cookieMatches = cookieTeam === team.teamCode;
    const keyMatches = Boolean(
      key && constantTimeEqual(team.leaderAccessToken, key)
    );
    const emailMatches = Boolean(
      userEmail && team.leader.email.trim().toLowerCase() === userEmail
    );

    if (!cookieMatches && !keyMatches && !emailMatches) {
      return null;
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
      .find({ teamCode: team.teamCode })
      .sort({ seatNumber: 1 })
      .toArray();
    const payments = await db
      .collection<PaymentDoc>('payments')
      .find(
        { teamCode: team.teamCode },
        {
          projection: {
            merchantOrderId: 1,
            razorpayOrderId: 1,
            razorpayPaymentId: 1,
            purpose: 1,
            seatsPurchased: 1,
            amountInr: 1,
            status: 1,
            providerMode: 1,
            paymentMethodDetail: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    const baseUrl = getBaseUrl(req);
    const joinUrl = `${baseUrl}/join/${team.inviteToken}`;
    const seatUnitPrice =
      pricing.discountPerSeatInr > 0
        ? pricing.finalUnitPriceInr
        : team.paidSeats > 0 && team.totalPaidAmountInr > 0
          ? Math.max(1, Math.round(team.totalPaidAmountInr / team.paidSeats))
          : cfg.ticketPriceInr;
    const whatsappUrl = buildWhatsAppInviteUrl({
      baseUrl,
      team,
      unitPriceInr: seatUnitPrice,
    });

    return {
      authenticatedViaKey: (keyMatches || emailMatches) && !cookieMatches,
      payload: {
        team: {
          teamCode: team.teamCode,
          teamName: team.teamName,
          inviteToken: team.inviteToken,
          participationType: team.participationType,
          paymentModel: team.paymentModel,
          maxTeamSize: team.maxTeamSize,
          paidSeats: team.paidSeats,
          claimedSeats: team.claimedSeats,
          allowSelfPayJoin: team.allowSelfPayJoin,
          trackId: team.trackId,
          trackTitle: team.trackTitle,
          projectTitle: team.projectTitle,
          projectAbstract: team.projectAbstract,
          techStack: team.techStack,
          referralCode: pricing.code,
          totalDiscountInr: team.totalDiscountInr || 0,
          leader: team.leader,
          totalPaidAmountInr: team.totalPaidAmountInr,
          createdAt: team.createdAt,
        },
        joinUrl,
        whatsappUrl,
        ticketPriceInr: pricing.finalUnitPriceInr,
        baseTicketPriceInr: cfg.ticketPriceInr,
        discountPerSeatInr: pricing.discountPerSeatInr,
        globalMaxTeamSize: cfg.maxTeamSize,
        members: members.map((m) => ({
          ticketId: m.ticketId,
          qrSignature: m.qrSignature,
          role: m.role,
          seatNumber: m.seatNumber,
          fullName: m.fullName,
          email: m.email,
          phone: m.phone,
          whatsappNumber: m.whatsappNumber,
          organization: m.organization,
          degreeOrRole: m.degreeOrRole,
          skills: m.skills,
          tshirtSize: m.tshirtSize,
          dietaryPreference: m.dietaryPreference,
          paymentStatus: m.paymentStatus,
          checkedIn: m.checkedIn,
          confirmationEmailSent: m.confirmationEmailSent,
        })),
        payments,
      },
    };
  });
}

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const teamCode = req.nextUrl.searchParams.get('team')?.trim() || '';
    const key = req.nextUrl.searchParams.get('key')?.trim() || null;

    if (key) {
      const clientIp = getClientIp(req);
      const retryAfter = await withMongoDb(getDatabaseName(), async (db) => {
        const rate = await checkRateLimit({
          db,
          bucket: 'team_key_auth',
          identifier: clientIp,
          max: 25,
          windowMs: 15 * 60 * 1000,
        });
        return rate.allowed ? 0 : rate.retryAfterSec;
      });
      if (retryAfter > 0) return rateLimitExceededResponse(retryAfter);
    }

    const data = await loadAuthorizedTeam(req, teamCode, key);
    if (!data) {
      return NextResponse.json(
        { error: 'Sign in with your Team Code and registered credentials.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true, ...data.payload });
    if (data.authenticatedViaKey) {
      await withMongoDb(getDatabaseName(), (db) =>
        setSignedLeaderCookie(req, res, db, data.payload.team.teamCode)
      );
    }
    return res;
  } catch (err) {
    console.error('Team GET error:', err);
    return NextResponse.json(
      { error: 'Unable to load team dashboard.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      teamCode?: string;
      key?: string;
      projectTitle?: string;
      projectAbstract?: string;
      techStack?: string;
      trackId?: string;
      maxTeamSize?: number;
      allowSelfPayJoin?: boolean;
      regenerateInvite?: boolean;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const teamCode = body.teamCode?.trim().toUpperCase() || '';
    const key = body.key?.trim() || null;

    const updated = await withMongoDb(getDatabaseName(), async (db) => {
      const [cookieTeam, userEmail] = await Promise.all([
        getVerifiedLeaderSessionTeam(req, db),
        getVerifiedUserEmail(req, db),
      ]);
      const effectiveCode = teamCode || cookieTeam || '';
      const team = effectiveCode
        ? await db
            .collection<TeamDoc>('teams')
            .findOne({ teamCode: effectiveCode, status: 'confirmed' })
        : userEmail
          ? await db
              .collection<TeamDoc>('teams')
              .findOne(
                { 'leader.email': userEmail, status: 'confirmed' },
                { sort: { createdAt: -1 } }
              )
          : null;
      if (!team) {
        return {
          ok: false,
          statusCode: 401,
          error: 'Unauthorized team access.',
        };
      }
      const cookieOk = cookieTeam === team.teamCode;
      const keyOk = Boolean(
        key && constantTimeEqual(team.leaderAccessToken, key)
      );
      const emailOk = Boolean(
        userEmail && team.leader.email.trim().toLowerCase() === userEmail
      );
      if (!cookieOk && !keyOk && !emailOk) {
        return {
          ok: false,
          statusCode: 401,
          error: 'Unauthorized team access.',
        };
      }

      const cfg = await getEffectiveIntegrations(db);
      const setPayload: Partial<TeamDoc> = {
        updatedAt: new Date(),
      };

      if (typeof body.projectTitle === 'string') {
        setPayload.projectTitle = body.projectTitle.trim().slice(0, 120);
      }
      if (typeof body.projectAbstract === 'string') {
        setPayload.projectAbstract = body.projectAbstract.trim().slice(0, 1200);
      }
      if (typeof body.techStack === 'string') {
        setPayload.techStack = body.techStack.trim().slice(0, 200);
      }
      if (typeof body.trackId === 'string') {
        const track = tracksConfig.tracks.find((t) => t.id === body.trackId);
        if (track) {
          setPayload.trackId = track.id;
          setPayload.trackTitle = track.title;
        }
      }
      if (
        typeof body.maxTeamSize === 'number' &&
        Number.isFinite(body.maxTeamSize)
      ) {
        const clamped = Math.min(
          cfg.maxTeamSize,
          Math.max(
            team.claimedSeats,
            team.paidSeats,
            Math.round(body.maxTeamSize)
          )
        );
        setPayload.maxTeamSize = clamped;
        setPayload.participationType = clamped > 1 ? 'team' : 'solo';
      }
      if (typeof body.allowSelfPayJoin === 'boolean') {
        setPayload.allowSelfPayJoin = body.allowSelfPayJoin;
      }
      if (body.regenerateInvite) {
        setPayload.inviteToken = generateSecureToken(12);
      }

      await db
        .collection<TeamDoc>('teams')
        .updateOne({ teamCode: team.teamCode }, { $set: setPayload });

      return { ok: true, teamCode: team.teamCode };
    });

    if (!updated.ok || !updated.teamCode) {
      return NextResponse.json(
        { error: updated.error },
        { status: updated.statusCode || 400 }
      );
    }

    const refreshed = await loadAuthorizedTeam(req, updated.teamCode, key);
    return NextResponse.json({ ok: true, ...refreshed?.payload });
  } catch (err) {
    console.error('Team PATCH error:', err);
    return NextResponse.json(
      { error: 'Unable to update team settings.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(LEADER_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 0,
  });
  return res;
}
