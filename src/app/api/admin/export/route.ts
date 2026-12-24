import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getAllVolunteersLeaderboard } from '@/lib/volunteers';
import {
  InterestLeadDoc,
  ParticipantDoc,
  PaymentDoc,
  SponsorEnquiryDoc,
  TeamDoc,
} from '@/types/registration';

type ExportDataset =
  | 'participants'
  | 'teams'
  | 'payments'
  | 'volunteers'
  | 'sponsors'
  | 'interest';

function csvEscape(value: unknown): string {
  let str = String(value ?? '');
  // Prevent Excel/Sheets CSV formula injection
  if (/^[\s]*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatCsv(headers: string[], rows: unknown[][]): string {
  return [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\r\n');
}

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const rawDataset = req.nextUrl.searchParams.get('dataset')?.trim() || '';
    const dataset: ExportDataset =
      rawDataset === 'teams' ||
      rawDataset === 'payments' ||
      rawDataset === 'volunteers' ||
      rawDataset === 'sponsors' ||
      rawDataset === 'interest'
        ? rawDataset
        : 'participants';

    const csv = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return null;
      }

      if (dataset === 'teams') {
        const teams = await db
          .collection<TeamDoc>('teams')
          .find({})
          .sort({ createdAt: -1 })
          .toArray();
        return formatCsv(
          [
            'Team Code',
            'Team Name',
            'Type',
            'Payment Model',
            'Track',
            'Project Title',
            'Leader Name',
            'Leader Email',
            'Leader Phone',
            'Leader WhatsApp',
            'Organization',
            'City',
            'State',
            'Claimed Seats',
            'Paid Seats',
            'Max Team Size',
            'Referral Code',
            'Discount Given (INR)',
            'Total Paid (INR)',
            'Refund Status',
            'Refunded (INR)',
            'Refund IDs',
            'Merchant Order ID',
            'Razorpay Order ID',
            'Razorpay Payment ID',
            'Status',
            'Created At',
          ],
          teams.map((t) => [
            t.teamCode,
            t.teamName,
            t.participationType,
            t.paymentModel,
            t.trackTitle,
            t.projectTitle || '',
            t.leader.name,
            t.leader.email,
            t.leader.phone,
            t.leader.whatsappNumber,
            t.leader.organization,
            t.leader.city,
            t.leader.state,
            t.claimedSeats,
            t.paidSeats,
            t.maxTeamSize,
            t.referralCode || '',
            t.totalDiscountInr || 0,
            t.totalPaidAmountInr,
            t.refundStatus || 'none',
            t.refundedAmountInr || 0,
            (t.refundIds || []).join(' | '),
            t.merchantOrderId || '',
            t.razorpayOrderId || '',
            t.razorpayPaymentId || '',
            t.status,
            t.createdAt ? new Date(t.createdAt).toISOString() : '',
          ])
        );
      }

      if (dataset === 'payments') {
        const payments = await db
          .collection<PaymentDoc>('payments')
          .find({}, { projection: { draftPayload: 0 } })
          .sort({ createdAt: -1 })
          .toArray();
        return formatCsv(
          [
            'Merchant Order ID',
            'Razorpay Order ID',
            'Razorpay Payment ID',
            'Purpose',
            'Team Code',
            'Payer Name',
            'Payer Email',
            'Payer Phone',
            'Seats',
            'Original Amount (INR)',
            'Discount (INR)',
            'Amount Paid (INR)',
            'Referral Code',
            'Gateway Mode',
            'Gateway Env',
            'Method Detail',
            'Status',
            'Refund Status',
            'Refund ID',
            'Refunded (INR)',
            'Created At',
            'Completed At',
          ],
          payments.map((p) => [
            p.merchantOrderId,
            p.razorpayOrderId || '',
            p.razorpayPaymentId || p.phonepeTransactionId || '',
            p.purpose,
            p.teamCode,
            p.payerName,
            p.payerEmail,
            p.payerPhone,
            p.seatsPurchased,
            p.originalAmountInr ?? p.amountInr,
            p.discountInr ?? 0,
            p.amountInr,
            p.referralCode || '',
            p.providerMode,
            p.providerEnv,
            p.paymentMethodDetail || '',
            p.status,
            p.refundStatus || '',
            p.refundId || '',
            p.refundAmountInr || 0,
            p.createdAt ? new Date(p.createdAt).toISOString() : '',
            p.completedAt ? new Date(p.completedAt).toISOString() : '',
          ])
        );
      }

      if (dataset === 'volunteers') {
        const list = await getAllVolunteersLeaderboard(db);
        return formatCsv(
          [
            'Code',
            'Name',
            'Email',
            'Phone',
            'Organization',
            'Role Title',
            'City',
            'Availability',
            'Active',
            'Discount Label',
            'Link Clicks',
            'Referred Teams',
            'Referred Hackers',
            'Revenue (INR)',
            'Discount Given (INR)',
            'Created By',
            'Created At',
          ],
          list.map((v) => [
            v.code,
            v.name,
            v.email,
            v.phone,
            v.organization,
            v.roleTitle,
            v.city || '',
            v.availability || 'both',
            v.active ? 'YES' : 'NO',
            v.discountLabel,
            v.linkClicks,
            v.referredTeamsCount,
            v.referredParticipantsCount,
            v.referredRevenueInr,
            v.totalDiscountGivenInr,
            v.createdBy,
            v.createdAt ? new Date(v.createdAt).toISOString() : '',
          ])
        );
      }

      if (dataset === 'sponsors') {
        const leads = await db
          .collection<SponsorEnquiryDoc>('sponsor_enquiries')
          .find({})
          .sort({ createdAt: -1 })
          .toArray();
        return formatCsv(
          [
            'Contact Name',
            'Organization',
            'Email',
            'Phone',
            'Tier',
            'How To Help',
            'Status',
            'Admin Notes',
            'Submitted At',
          ],
          leads.map((s) => [
            s.contactName,
            s.organization,
            s.email,
            s.phone,
            s.tier,
            s.howToHelp,
            s.status || 'new',
            s.adminNotes || '',
            s.createdAt ? new Date(s.createdAt).toISOString() : '',
          ])
        );
      }

      if (dataset === 'interest') {
        const leads = await db
          .collection<InterestLeadDoc>(
            process.env.MONGODB_COLLECTION || 'early_bird_interest'
          )
          .find({})
          .sort({ createdAt: -1 })
          .toArray();
        return formatCsv(
          [
            'Name',
            'Email',
            'Category',
            'Organization',
            'Role / Course',
            'Status',
            'Admin Notes',
            'Submitted At',
          ],
          leads.map((l) => [
            l.name,
            l.email,
            l.profileType,
            l.organization,
            l.professionRole || '',
            l.status || 'new',
            l.adminNotes || '',
            l.createdAt ? new Date(l.createdAt).toISOString() : '',
          ])
        );
      }

      const [teams, participants] = await Promise.all([
        db.collection<TeamDoc>('teams').find({}).toArray(),
        db
          .collection<ParticipantDoc>('participants')
          .find({})
          .sort({ teamCode: 1, seatNumber: 1 })
          .toArray(),
      ]);

      const teamMap = new Map(teams.map((t) => [t.teamCode, t]));
      return formatCsv(
        [
          'Ticket ID',
          'Team Code',
          'Team Name',
          'Participation Type',
          'Track',
          'Role',
          'Seat #',
          'Full Name',
          'Email',
          'Phone',
          'WhatsApp',
          'Category',
          'Organization',
          'Degree/Role',
          'Grad Year',
          'City',
          'State',
          'Skills',
          'T-Shirt',
          'Dietary',
          'Emergency Contact',
          'Emergency Phone',
          'Payment Status',
          'Ticket Amount (INR)',
          'Referral / Coupon Code',
          'Team Discount (INR)',
          'Payment Order ID',
          'Merchant Order ID',
          'Razorpay Order ID',
          'Razorpay Payment ID',
          'Leader Name',
          'Leader Email',
          'Leader Phone',
          'Checked In',
          'Email Sent',
          'Registered At',
        ],
        participants.map((p) => {
          const team = teamMap.get(p.teamCode);
          return [
            p.ticketId,
            p.teamCode,
            p.teamName,
            team?.participationType || '',
            team?.trackTitle || '',
            p.role,
            p.seatNumber,
            p.fullName,
            p.email,
            p.phone,
            p.whatsappNumber,
            p.profileType,
            p.organization,
            p.degreeOrRole,
            p.graduationYear,
            p.city,
            p.state,
            (p.skills || []).join(' | '),
            p.tshirtSize,
            p.dietaryPreference,
            p.emergencyContactName,
            p.emergencyContactPhone,
            p.paymentStatus,
            p.ticketAmountInr,
            p.referralCode || team?.referralCode || '',
            team?.totalDiscountInr || 0,
            p.paymentOrderId,
            p.merchantOrderId || p.paymentOrderId || '',
            p.razorpayOrderId || '',
            p.razorpayPaymentId || '',
            team?.leader.name || '',
            team?.leader.email || '',
            team?.leader.phone || '',
            p.checkedIn ? 'YES' : 'NO',
            p.confirmationEmailSent ? 'YES' : 'NO',
            p.createdAt ? new Date(p.createdAt).toISOString() : '',
          ];
        })
      );
    });

    if (csv === null) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const filename =
      dataset === 'participants'
        ? 'amdavad-hacks-2027-registrations.csv'
        : `amdavad-hacks-2027-${dataset}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('Admin CSV export error:', err);
    return NextResponse.json(
      { error: 'Unable to export CSV.' },
      { status: 500 }
    );
  }
}
