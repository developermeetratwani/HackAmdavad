import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { sendCustomAdminEmail } from '@/lib/email';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { ADMIN_EMAIL_SENDERS } from '@/types/registration';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_SENDERS = new Map(
  ADMIN_EMAIL_SENDERS.map((sender) => [sender.email.toLowerCase(), sender])
);

export async function POST(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      fromEmail?: string;
      fromName?: string;
      replyTo?: string;
      to?: string;
      subject?: string;
      message?: string;
    };

    const fromEmail = body.fromEmail?.trim().toLowerCase() || '';
    const senderConfig = ALLOWED_SENDERS.get(fromEmail);
    if (!senderConfig) {
      return NextResponse.json(
        { error: 'Please select an approved @amdavadhacks.com sender address.' },
        { status: 400 }
      );
    }

    const fromName = (body.fromName || senderConfig.defaultName)
      .replace(/[\r\n<>"]/g, '')
      .trim()
      .slice(0, 80);

    const replyToRaw = body.replyTo?.trim().toLowerCase() || '';
    if (replyToRaw && !EMAIL_RE.test(replyToRaw)) {
      return NextResponse.json(
        { error: 'Reply-To must be a valid email address.' },
        { status: 400 }
      );
    }

    const rawTokens = (body.to || '')
      .split(/[,;\n]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    const recipients = Array.from(new Set(rawTokens));

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: 'Enter at least one recipient email address.' },
        { status: 400 }
      );
    }
    if (recipients.length > 50) {
      return NextResponse.json(
        {
          error:
            'Maximum 50 recipients per email (to protect your daily sending limit).',
        },
        { status: 400 }
      );
    }

    const invalid = recipients.filter((addr) => !EMAIL_RE.test(addr));
    if (invalid.length > 0) {
      return NextResponse.json(
        { error: `Invalid email address(es): ${invalid.slice(0, 3).join(', ')}` },
        { status: 400 }
      );
    }

    const subject = (body.subject || '').replace(/[\r\n]+/g, ' ').trim();
    if (!subject || subject.length > 200) {
      return NextResponse.json(
        { error: 'Subject is required (max 200 characters).' },
        { status: 400 }
      );
    }

    const message = (body.message || '').trim();
    if (!message || message.length > 10000) {
      return NextResponse.json(
        { error: 'Message body is required (max 10,000 characters).' },
        { status: 400 }
      );
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const dispatch = await sendCustomAdminEmail({
        db,
        fromEmail: senderConfig.email,
        fromName: fromName || senderConfig.defaultName,
        replyTo: replyToRaw || senderConfig.email,
        recipients,
        subject,
        messageText: message,
      });

      if (dispatch.status === 'failed') {
        return {
          ok: false,
          status: 400,
          error: `Email delivery failed (${dispatch.provider}): ${dispatch.error}`,
        };
      }

      return {
        ok: true,
        status: 200,
        dispatch,
        recipientCount: recipients.length,
        message:
          dispatch.status === 'sent'
            ? `Email sent to ${recipients.length} recipient${recipients.length === 1 ? '' : 's'} from ${senderConfig.email} via ${dispatch.provider}!`
            : 'Email provider is not active — message saved to the Email Preview Vault.',
      };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('Admin custom email error:', err);
    return NextResponse.json(
      { error: 'Unable to send custom email.' },
      { status: 500 }
    );
  }
}
