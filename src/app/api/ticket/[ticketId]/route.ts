import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { constantTimeEqual } from '@/lib/crypto-utils';
import {
  buildWhatsAppInviteUrl,
  generateQrCodeDataUrl,
  sendConfirmationTicketEmail,
} from '@/lib/email';
import {
  addTicketToSessionCookie,
  getVerifiedLeaderSessionTeam,
  hasTicketSessionAccess,
} from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/rate-limit';
import { getEffectiveIntegrations } from '@/lib/settings';
import { getBaseUrl } from '@/lib/validation';
import { EmailLogDoc, ParticipantDoc, TeamDoc } from '@/types/registration';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ ticketId: string }> }
) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const { ticketId } = await context.params;
    const normalizedTicketId = ticketId.trim().toUpperCase();
    const key = req.nextUrl.searchParams.get('key')?.trim() || '';
    const clientIp = getClientIp(req);

    const data = await withMongoDb(getDatabaseName(), async (db) => {
      if (key) {
        const rate = await checkRateLimit({
          db,
          bucket: 'ticket_key_view',
          identifier: clientIp,
          max: 40,
          windowMs: 15 * 60 * 1000,
        });
        if (!rate.allowed) {
          return {
            status: 429 as const,
            retryAfter: rate.retryAfterSec,
          };
        }
      }

      const participant = await db
        .collection<ParticipantDoc>('participants')
        .findOne({ ticketId: normalizedTicketId });
      if (!participant) return { status: 404 as const };

      const [adminOk, ticketCookieOk, leaderTeam] = await Promise.all([
        isAdminAuthenticated(req, db),
        hasTicketSessionAccess(req, db, participant.ticketId),
        getVerifiedLeaderSessionTeam(req, db),
      ]);
      const leaderOk = leaderTeam === participant.teamCode;
      const keyOk = Boolean(
        key && constantTimeEqual(participant.qrSignature, key)
      );

      if (!adminOk && !ticketCookieOk && !leaderOk && !keyOk) {
        return { status: 401 as const };
      }

      const team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode: participant.teamCode });
      if (!team) return { status: 404 as const };

      const cfg = await getEffectiveIntegrations(db);
      const baseUrl = getBaseUrl(req);
      const verifyUrl = `${baseUrl}/verify?ticket=${encodeURIComponent(participant.ticketId)}&sig=${encodeURIComponent(participant.qrSignature)}`;
      const qrDataUrl = await generateQrCodeDataUrl(verifyUrl);

      const members = await db
        .collection<ParticipantDoc>('participants')
        .find(
          { teamCode: team.teamCode },
          {
            projection: {
              ticketId: 1,
              fullName: 1,
              role: 1,
              seatNumber: 1,
              organization: 1,
              paymentStatus: 1,
              checkedIn: 1,
            },
          }
        )
        .sort({ seatNumber: 1 })
        .toArray();

      const latestEmail = await db
        .collection<EmailLogDoc>('email_logs')
        .find({ ticketId: participant.ticketId })
        .sort({ createdAt: -1 })
        .limit(1)
        .toArray();

      return {
        status: 200 as const,
        grantTicketCookie: keyOk && !ticketCookieOk,
        ticketId: participant.ticketId,
        payload: {
          ok: true,
          participant: {
            ticketId: participant.ticketId,
            role: participant.role,
            seatNumber: participant.seatNumber,
            fullName: participant.fullName,
            email: participant.email,
            phone: participant.phone,
            organization: participant.organization,
            degreeOrRole: participant.degreeOrRole,
            city: participant.city,
            state: participant.state,
            tshirtSize: participant.tshirtSize,
            dietaryPreference: participant.dietaryPreference,
            skills: participant.skills,
            paymentStatus: participant.paymentStatus,
            paymentOrderId: participant.paymentOrderId,
            ticketAmountInr: participant.ticketAmountInr,
            checkedIn: participant.checkedIn,
            confirmationEmailSent: participant.confirmationEmailSent,
            confirmationEmailProvider: participant.confirmationEmailProvider,
            createdAt: participant.createdAt,
          },
          team: {
            teamCode: team.teamCode,
            teamName: team.teamName,
            trackTitle: team.trackTitle,
            maxTeamSize: team.maxTeamSize,
            paidSeats: team.paidSeats,
            claimedSeats: team.claimedSeats,
            allowSelfPayJoin: team.allowSelfPayJoin,
            leaderName: team.leader.name,
            canManageTeam:
              participant.role === 'leader' && (leaderOk || adminOk),
          },
          members,
          qrDataUrl,
          verifyUrl,
          joinUrl: `${baseUrl}/join/${team.inviteToken}`,
          whatsappUrl: buildWhatsAppInviteUrl({
            baseUrl,
            team,
            unitPriceInr:
              team.paidSeats > 0 && team.totalPaidAmountInr > 0
                ? Math.max(
                    1,
                    Math.round(team.totalPaidAmountInr / team.paidSeats)
                  )
                : cfg.ticketPriceInr,
          }),
          eventInfo: {
            dates: cfg.eventDatesText,
            venue: cfg.venueText,
          },
          latestEmailLog: latestEmail[0]
            ? {
                status: latestEmail[0].status,
                provider: latestEmail[0].provider,
                subject: latestEmail[0].subject,
                createdAt: latestEmail[0].createdAt,
              }
            : null,
        },
      };
    });

    if (data.status === 429 && 'retryAfter' in data && data.retryAfter) {
      return rateLimitExceededResponse(data.retryAfter);
    }
    if (data.status === 404) {
      return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
    }
    if (data.status === 401) {
      return NextResponse.json(
        { error: 'Valid ticket verification key or session is required.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json(data.payload);
    if (data.grantTicketCookie) {
      await withMongoDb(getDatabaseName(), (db) =>
        addTicketToSessionCookie(req, res, db, data.ticketId)
      );
    }
    return res;
  } catch (err) {
    console.error('Ticket fetch error:', err);
    return NextResponse.json(
      { error: 'Unable to load ticket details.' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ ticketId: string }> }
) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const { ticketId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { key?: string };
    const key = body.key?.trim() || '';
    const baseUrl = getBaseUrl(req);
    const clientIp = getClientIp(req);

    const res = await withMongoDb(getDatabaseName(), async (db) => {
      const rate = await checkRateLimit({
        db,
        bucket: 'ticket_resend',
        identifier: clientIp,
        max: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rate.allowed) {
        return {
          ok: false,
          status: 429,
          retryAfter: rate.retryAfterSec,
        };
      }

      const participant = await db
        .collection<ParticipantDoc>('participants')
        .findOne({ ticketId: ticketId.trim().toUpperCase() });
      if (!participant) {
        return { ok: false, status: 404, error: 'Ticket not found.' };
      }

      const [adminOk, ticketCookieOk, leaderTeam] = await Promise.all([
        isAdminAuthenticated(req, db),
        hasTicketSessionAccess(req, db, participant.ticketId),
        getVerifiedLeaderSessionTeam(req, db),
      ]);
      const leaderOk = leaderTeam === participant.teamCode;
      const keyOk = Boolean(
        key && constantTimeEqual(participant.qrSignature, key)
      );

      if (!adminOk && !ticketCookieOk && !leaderOk && !keyOk) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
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

    if (res.status === 429 && 'retryAfter' in res && res.retryAfter) {
      return rateLimitExceededResponse(res.retryAfter);
    }

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json({ ok: true, dispatch: res.dispatch });
  } catch (err) {
    console.error('Ticket email resend error:', err);
    return NextResponse.json(
      { error: 'Unable to resend confirmation ticket email.' },
      { status: 500 }
    );
  }
}
