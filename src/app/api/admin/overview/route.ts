import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import {
  EmailLogDoc,
  ParticipantDoc,
  PaymentDoc,
  TeamDoc,
} from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const data = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return null;
      }

      const [
        teams,
        participants,
        payments,
        emailLogs,
        interestCount,
        sponsorCount,
      ] = await Promise.all([
        db
          .collection<TeamDoc>('teams')
          .find({})
          .sort({ createdAt: -1 })
          .toArray(),
        db
          .collection<ParticipantDoc>('participants')
          .find({})
          .sort({ createdAt: -1 })
          .toArray(),
        db
          .collection<PaymentDoc>('payments')
          .find(
            {},
            {
              projection: {
                draftPayload: 0,
              },
            }
          )
          .sort({ createdAt: -1 })
          .limit(200)
          .toArray(),
        db
          .collection<EmailLogDoc>('email_logs')
          .find({})
          .sort({ createdAt: -1 })
          .limit(100)
          .toArray(),
        db
          .collection(process.env.MONGODB_COLLECTION || 'early_bird_interest')
          .countDocuments(),
        db.collection('sponsor_enquiries').countDocuments(),
      ]);

      const completedPayments = payments.filter(
        (p) => p.status === 'COMPLETED'
      );
      const totalRevenueInr = completedPayments.reduce(
        (sum, p) => sum + (p.amountInr || 0),
        0
      );
      const checkedInCount = participants.filter((p) => p.checkedIn).length;
      const soloCount = teams.filter((t) => t.maxTeamSize === 1).length;

      const tshirtCounts: Record<string, number> = {};
      const dietaryCounts: Record<string, number> = {};
      const trackCounts: Record<string, number> = {};

      for (const p of participants) {
        tshirtCounts[p.tshirtSize] = (tshirtCounts[p.tshirtSize] || 0) + 1;
        dietaryCounts[p.dietaryPreference] =
          (dietaryCounts[p.dietaryPreference] || 0) + 1;
      }
      for (const t of teams) {
        trackCounts[t.trackTitle] = (trackCounts[t.trackTitle] || 0) + 1;
      }

      return {
        ok: true,
        stats: {
          totalTeams: teams.length,
          soloTeams: soloCount,
          totalParticipants: participants.length,
          totalRevenueInr,
          completedPaymentsCount: completedPayments.length,
          pendingPaymentsCount: payments.filter(
            (p) => p.status === 'INITIATED' || p.status === 'PENDING'
          ).length,
          checkedInCount,
          referredTeamsCount: teams.filter((t) => Boolean(t.referralCode))
            .length,
          interestCount,
          sponsorCount,
          tshirtCounts,
          dietaryCounts,
          trackCounts,
        },
        teams: teams.map((t) => ({
          teamCode: t.teamCode,
          teamName: t.teamName,
          participationType: t.participationType,
          paymentModel: t.paymentModel,
          maxTeamSize: t.maxTeamSize,
          paidSeats: t.paidSeats,
          claimedSeats: t.claimedSeats,
          allowSelfPayJoin: t.allowSelfPayJoin,
          trackId: t.trackId,
          trackTitle: t.trackTitle,
          projectTitle: t.projectTitle,
          leader: t.leader,
          referralCode: t.referralCode || null,
          volunteerName: t.volunteerName || null,
          totalDiscountInr: t.totalDiscountInr || 0,
          totalPaidAmountInr: t.totalPaidAmountInr,
          status: t.status,
          createdAt: t.createdAt,
        })),
        participants,
        payments,
        emailLogs,
      };
    });

    if (!data) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('Admin overview error:', err);
    return NextResponse.json(
      { error: 'Unable to load admin overview.' },
      { status: 500 }
    );
  }
}
