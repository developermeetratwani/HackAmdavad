import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getPaymentRefundTotals } from '@/lib/refund-service';
import {
  EmailLogDoc,
  ParticipantDoc,
  PaymentDoc,
  TeamDoc,
  UserAccountDoc,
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
        users,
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
          .toArray(),
        db
          .collection<EmailLogDoc>('email_logs')
          .find({})
          .sort({ createdAt: -1 })
          .limit(100)
          .toArray(),
        db
          .collection<UserAccountDoc>('users')
          .find(
            {},
            {
              projection: {
                passwordHash: 0,
              },
            }
          )
          .sort({ createdAt: -1 })
          .toArray(),
        db
          .collection(process.env.MONGODB_COLLECTION || 'early_bird_interest')
          .countDocuments(),
        db.collection('sponsor_enquiries').countDocuments(),
      ]);

      const completedOrRefundedPayments = payments.filter(
        (p) =>
          p.status === 'COMPLETED' ||
          p.status === 'PARTIALLY_REFUNDED' ||
          p.status === 'REFUNDED'
      );
      const completedPayments = payments.filter(
        (p) => p.status === 'COMPLETED' || p.status === 'PARTIALLY_REFUNDED'
      );
      const pendingPayments = payments.filter(
        (p) => p.status === 'INITIATED' || p.status === 'PENDING'
      );
      const failedPayments = payments.filter((p) => p.status === 'FAILED');

      let grossRevenuePaise = 0;
      let refundedAmountPaise = 0;
      let pendingRefundAmountPaise = 0;
      let refundedPaymentsCount = 0;
      let partiallyRefundedPaymentsCount = 0;
      let pendingRefundsCount = 0;

      for (const p of completedOrRefundedPayments) {
        grossRevenuePaise += p.amountPaise || (p.amountInr || 0) * 100;
        const rTotals = getPaymentRefundTotals(p);
        refundedAmountPaise += rTotals.processedPaise;
        pendingRefundAmountPaise += rTotals.pendingPaise;
        if (p.status === 'REFUNDED') refundedPaymentsCount += 1;
        if (p.status === 'PARTIALLY_REFUNDED') {
          partiallyRefundedPaymentsCount += 1;
        }
        if (rTotals.pendingPaise > 0) pendingRefundsCount += 1;
      }

      const netRevenuePaise = Math.max(
        0,
        grossRevenuePaise - refundedAmountPaise
      );
      const grossRevenueInr = Math.round(grossRevenuePaise / 100);
      const refundedAmountInr = Math.round(refundedAmountPaise / 100);
      const pendingRefundAmountInr = Math.round(pendingRefundAmountPaise / 100);
      const totalRevenueInr = Math.round(netRevenuePaise / 100);
      const pendingPaymentsAmountInr = pendingPayments.reduce(
        (sum, p) => sum + (p.amountInr || 0),
        0
      );
      const failedPaymentsAmountInr = failedPayments.reduce(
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
          grossRevenueInr,
          refundedAmountInr,
          pendingRefundAmountInr,
          pendingPaymentsAmountInr,
          failedPaymentsAmountInr,
          completedPaymentsCount: completedPayments.length,
          pendingPaymentsCount: pendingPayments.length,
          failedPaymentsCount: failedPayments.length,
          refundedPaymentsCount,
          partiallyRefundedPaymentsCount,
          pendingRefundsCount,
          checkedInCount,
          referredTeamsCount: teams.filter((t) => Boolean(t.referralCode))
            .length,
          interestCount,
          sponsorCount,
          usersCount: users.length,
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
          refundStatus: t.refundStatus || 'none',
          refundIds: t.refundIds || [],
          refundedAmountInr: t.refundedAmountInr || 0,
          merchantOrderId: t.merchantOrderId || null,
          razorpayOrderId: t.razorpayOrderId || null,
          razorpayPaymentId: t.razorpayPaymentId || null,
          razorpayPaymentIds: t.razorpayPaymentIds || [],
          status: t.status,
          createdAt: t.createdAt,
        })),
        participants,
        payments: payments.slice(0, 500),
        emailLogs,
        users: users.map((u) => ({
          email: u.email,
          name: u.name,
          organization: u.organization || '',
          profileType: u.profileType || 'college',
          createdAt: u.createdAt,
        })),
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
