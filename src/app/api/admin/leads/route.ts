import { ObjectId } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { safeReadJson } from '@/lib/validation';
import {
  InterestLeadDoc,
  LeadStatus,
  SponsorEnquiryDoc,
} from '@/types/registration';

const VALID_LEAD_STATUSES: LeadStatus[] = [
  'new',
  'contacted',
  'confirmed',
  'archived',
];

export async function GET(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const interestCollectionName =
      process.env.MONGODB_COLLECTION || 'early_bird_interest';

    const data = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return null;
      }

      const [interestLeads, sponsorEnquiries] = await Promise.all([
        db
          .collection<InterestLeadDoc>(interestCollectionName)
          .find({})
          .sort({ createdAt: -1 })
          .limit(300)
          .toArray(),
        db
          .collection<SponsorEnquiryDoc>('sponsor_enquiries')
          .find({})
          .sort({ createdAt: -1 })
          .limit(300)
          .toArray(),
      ]);

      return {
        ok: true,
        interestLeads: interestLeads.map((item) => ({
          id: String(item._id),
          name: item.name,
          email: item.email,
          profileType: item.profileType,
          organization: item.organization,
          professionRole: item.professionRole || '',
          status: item.status || 'new',
          adminNotes: item.adminNotes || '',
          createdAt: item.createdAt,
        })),
        sponsorEnquiries: sponsorEnquiries.map((item) => ({
          id: String(item._id),
          contactName: item.contactName,
          organization: item.organization,
          email: item.email,
          phone: item.phone,
          tier: item.tier,
          howToHelp: item.howToHelp,
          status: item.status || 'new',
          adminNotes: item.adminNotes || '',
          createdAt: item.createdAt,
        })),
      };
    });

    if (!data) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('Admin leads GET error:', err);
    return NextResponse.json(
      { error: 'Unable to load leads.' },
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
      kind?: 'interest' | 'sponsor';
      id?: string;
      status?: LeadStatus;
      adminNotes?: string;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const kind = body.kind;
    const id = body.id?.trim() || '';
    if (kind !== 'interest' && kind !== 'sponsor') {
      return NextResponse.json(
        { error: 'Lead kind must be "interest" or "sponsor".' },
        { status: 400 }
      );
    }
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Valid lead ID is required.' },
        { status: 400 }
      );
    }

    if (body.status && !VALID_LEAD_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: 'Invalid lead status value.' },
        { status: 400 }
      );
    }

    const collectionName =
      kind === 'sponsor'
        ? 'sponsor_enquiries'
        : process.env.MONGODB_COLLECTION || 'early_bird_interest';

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (body.status) updates.status = body.status;
      if (typeof body.adminNotes === 'string') {
        updates.adminNotes = body.adminNotes.trim().slice(0, 500);
      }

      const updated = await db
        .collection(collectionName)
        .findOneAndUpdate(
          { _id: new ObjectId(id) },
          { $set: updates },
          { returnDocument: 'after' }
        );

      if (!updated) {
        return { ok: false, status: 404, error: 'Lead not found.' };
      }

      return {
        ok: true,
        status: 200,
        lead: {
          id: String(updated._id),
          status: (updated.status as LeadStatus) || 'new',
          adminNotes: (updated.adminNotes as string) || '',
        },
      };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ ok: true, lead: result.lead });
  } catch (err) {
    console.error('Admin leads PATCH error:', err);
    return NextResponse.json(
      { error: 'Unable to update lead.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const kind = req.nextUrl.searchParams.get('kind');
    const id = req.nextUrl.searchParams.get('id')?.trim() || '';
    if (kind !== 'interest' && kind !== 'sponsor') {
      return NextResponse.json(
        { error: 'Lead kind query param must be "interest" or "sponsor".' },
        { status: 400 }
      );
    }
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Valid lead ID is required.' },
        { status: 400 }
      );
    }

    const collectionName =
      kind === 'sponsor'
        ? 'sponsor_enquiries'
        : process.env.MONGODB_COLLECTION || 'early_bird_interest';

    const deleted = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }
      const res = await db
        .collection(collectionName)
        .deleteOne({ _id: new ObjectId(id) });
      if (res.deletedCount === 0) {
        return { ok: false, status: 404, error: 'Lead not found.' };
      }
      return { ok: true, status: 200 };
    });

    if (!deleted.ok) {
      return NextResponse.json(
        { error: deleted.error },
        { status: deleted.status }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Admin leads DELETE error:', err);
    return NextResponse.json(
      { error: 'Unable to delete lead.' },
      { status: 500 }
    );
  }
}
