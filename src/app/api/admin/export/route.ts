import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { ParticipantDoc, TeamDoc } from '@/types/registration';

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

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const csv = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return null;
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
      const headers = [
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
        'Leader Name',
        'Leader Email',
        'Leader Phone',
        'Checked In',
        'Email Sent',
        'Registered At',
      ];

      const rows = participants.map((p) => {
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
          team?.leader.name || '',
          team?.leader.email || '',
          team?.leader.phone || '',
          p.checkedIn ? 'YES' : 'NO',
          p.confirmationEmailSent ? 'YES' : 'NO',
          p.createdAt ? new Date(p.createdAt).toISOString() : '',
        ]
          .map(csvEscape)
          .join(',');
      });

      return [headers.map(csvEscape).join(','), ...rows].join('\r\n');
    });

    if (csv === null) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition':
          'attachment; filename="amdavad-hacks-2027-registrations.csv"',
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
