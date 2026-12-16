import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { ParticipantDoc } from '@/types/registration';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      ticketId?: string;
      checkedIn?: boolean;
    };

    const ticketId = body.ticketId?.trim().toUpperCase();
    if (!ticketId) {
      return NextResponse.json(
        { error: 'Ticket ID is required.' },
        { status: 400 }
      );
    }

    const res = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const nextCheckedIn =
        typeof body.checkedIn === 'boolean' ? body.checkedIn : true;

      const updated = await db
        .collection<ParticipantDoc>('participants')
        .findOneAndUpdate(
          { ticketId },
          {
            $set: {
              checkedIn: nextCheckedIn,
              checkedInAt: nextCheckedIn ? new Date() : null,
              checkedInBy: nextCheckedIn ? 'admin_console' : null,
              updatedAt: new Date(),
            },
          },
          { returnDocument: 'after' }
        );

      if (!updated) {
        return { ok: false, status: 404, error: 'Ticket ID not found.' };
      }

      return {
        ok: true,
        status: 200,
        ticketId: updated.ticketId,
        checkedIn: updated.checkedIn,
        checkedInAt: updated.checkedInAt,
      };
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json(res);
  } catch (err) {
    console.error('Admin checkin error:', err);
    return NextResponse.json(
      { error: 'Unable to update check-in status.' },
      { status: 500 }
    );
  }
}
