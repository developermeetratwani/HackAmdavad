import { Db } from 'mongodb';
import QRCode from 'qrcode';
import { EVENT_CONFIG } from '@/config/event';
import { isCloudflareWorkersRuntime } from '@/lib/mongodb';
import {
  EffectiveIntegrationsConfig,
  getEffectiveIntegrations,
  resolveEmailTransport,
} from '@/lib/settings';
import {
  EmailLogDoc,
  ParticipantDoc,
  TeamDoc,
  VolunteerDoc,
} from '@/types/registration';

export interface SendTicketEmailOptions {
  db: Db;
  participant: ParticipantDoc;
  team: TeamDoc;
  baseUrl: string;
  amountPaidLabel: string;
  paymentRef: string;
}

export interface EmailDispatchResult {
  status: 'sent' | 'logged_preview' | 'failed';
  provider: 'resend' | 'nodemailer_smtp' | 'preview_vault';
  messageId?: string | null;
  error?: string | null;
}

const EMAIL_LOGO_URL = 'https://amdavadhacks.com/amdavad-logo.png';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderBrandedEmail(opts: {
  title: string;
  bodyHtml: string;
  footerHtml?: string;
}): string {
  const footerBlock = opts.footerHtml
    ? `          <tr>
            <td style="background:#FFF9F0;padding:16px 28px;border-top:1px solid #E8D5B5;font-size:12px;color:#524a40;line-height:1.5;">
              ${opts.footerHtml}
            </td>
          </tr>`
    : '';

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#FFF9F0;font-family:Arial,Helvetica,sans-serif;color:#171717;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FFF9F0;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border:2px solid #D4A853;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#171717;padding:22px 28px;border-bottom:4px solid #F97316;">
              <img src="${EMAIL_LOGO_URL}" alt="${escapeHtml(EVENT_CONFIG.name)}" width="176" style="display:block;max-width:176px;width:100%;height:auto;margin:0 0 12px;border:0;" />
              <p style="margin:0;color:#D4A853;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">${escapeHtml(EVENT_CONFIG.tagline)}</p>
              <h1 style="margin:6px 0 0;color:#FFF9F0;font-size:22px;line-height:1.3;">${opts.title}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              ${opts.bodyHtml}
            </td>
          </tr>
${footerBlock}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildWhatsAppInviteUrl(opts: {
  baseUrl: string;
  team: TeamDoc;
  unitPriceInr?: number;
}): string {
  const { baseUrl, team, unitPriceInr = 99 } = opts;
  const joinUrl = `${baseUrl}/join/${team.inviteToken}`;
  const openPrepaidSeats = Math.max(0, team.paidSeats - team.claimedSeats);
  const pricingLine =
    openPrepaidSeats > 0
      ? `Your ₹${unitPriceInr} ticket seat is ALREADY PRE-PAID by ${team.leader.name}! Just fill your details to claim your QR Ticket.`
      : `Ticket is ₹${unitPriceInr} per person via Razorpay (UPI / Card / NetBanking / Wallet) to lock your seat.`;

  const text = [
    `Hey! Join my team "${team.teamName}" for ${EVENT_CONFIG.name} (${team.trackTitle})!`,
    ``,
    `Team Code: ${team.teamCode}`,
    pricingLine,
    ``,
    `Join here in 1 minute: ${joinUrl}`,
  ].join('\n');

  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function generateQrCodeDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 280,
    margin: 2,
    color: {
      dark: '#171717',
      light: '#FFF9F0',
    },
  });
}

export async function generateQrCodeSvg(payload: string): Promise<string> {
  return QRCode.toString(payload, {
    type: 'svg',
    width: 240,
    margin: 2,
    color: {
      dark: '#171717',
      light: '#FFF9F0',
    },
  });
}

async function generateQrBase64Png(payload: string): Promise<string> {
  const dataUrl = await generateQrCodeDataUrl(payload);
  return dataUrl.replace(/^data:image\/png;base64,/, '');
}

async function dispatchEmail(opts: {
  db: Db;
  cfg: EffectiveIntegrationsConfig;
  to: string;
  bcc?: string[];
  from?: string;
  replyTo?: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  logHtmlBody?: string;
  logTextBody?: string;
  type: EmailLogDoc['type'];
  teamCode?: string;
  ticketId?: string;
  qrBase64Png?: string;
}): Promise<EmailDispatchResult> {
  const transport = resolveEmailTransport(opts.cfg);
  const fromAddress = opts.from || opts.cfg.emailFrom;
  let status: EmailDispatchResult['status'] = 'logged_preview';
  let provider: EmailDispatchResult['provider'] = 'preview_vault';
  let messageId: string | null = null;
  let error: string | null = null;

  if (transport === 'resend') {
    provider = 'resend';
    try {
      const resendPayload: Record<string, unknown> = {
        from: fromAddress,
        to: [opts.to],
        subject: opts.subject,
        html: opts.htmlBody,
        text: opts.textBody,
      };
      if (opts.bcc && opts.bcc.length > 0) {
        resendPayload.bcc = opts.bcc;
      }
      if (opts.replyTo) {
        resendPayload.reply_to = opts.replyTo;
      }
      if (opts.qrBase64Png) {
        resendPayload.attachments = [
          {
            filename: 'amdavad-hacks-ticket-qr.png',
            content: opts.qrBase64Png,
            content_id: 'ticket-qr',
          },
        ];
      }

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opts.cfg.resendApiKey}`,
        },
        body: JSON.stringify(resendPayload),
      });

      const data = (await res.json()) as { id?: string; message?: string };
      if (!res.ok) {
        status = 'failed';
        error = data.message || `Resend HTTP ${res.status}`;
      } else {
        status = 'sent';
        messageId = data.id || null;
      }
    } catch (err) {
      status = 'failed';
      error = err instanceof Error ? err.message : 'Resend request failed.';
    }
  } else if (transport === 'smtp') {
    provider = 'nodemailer_smtp';
    if (isCloudflareWorkersRuntime()) {
      status = 'failed';
      error =
        'Nodemailer SMTP requires Node.js runtime. Use Resend API key for Cloudflare Workers.';
    } else {
      try {
        const dynamicImport = new Function(
          'specifier',
          'return import(specifier)'
        ) as (specifier: string) => Promise<{
          default: typeof import('nodemailer');
        }>;
        const nodemailerMod = await dynamicImport('nodemailer');
        const nodemailer = nodemailerMod.default;
        const transporter = nodemailer.createTransport({
          host: opts.cfg.smtpHost,
          port: opts.cfg.smtpPort || 587,
          secure: opts.cfg.smtpSecure,
          auth: {
            user: opts.cfg.smtpUser,
            pass: opts.cfg.smtpPass,
          },
        });

        const attachments = opts.qrBase64Png
          ? [
              {
                filename: 'ticket-qr.png',
                content: Buffer.from(opts.qrBase64Png, 'base64'),
                cid: 'ticket-qr',
              },
            ]
          : [];

        const info = await transporter.sendMail({
          from: fromAddress,
          to: opts.to,
          bcc: opts.bcc && opts.bcc.length > 0 ? opts.bcc : undefined,
          replyTo: opts.replyTo || undefined,
          subject: opts.subject,
          text: opts.textBody,
          html: opts.htmlBody,
          attachments,
        });

        status = 'sent';
        messageId = info.messageId || null;
      } catch (err) {
        status = 'failed';
        error = err instanceof Error ? err.message : 'SMTP delivery failed.';
      }
    }
  }

  const loggedTo =
    opts.bcc && opts.bcc.length > 0
      ? `${opts.bcc.length} recipients (BCC via ${opts.to})`
      : opts.to;

  await opts.db.collection<EmailLogDoc>('email_logs').insertOne({
    to: loggedTo,
    from: fromAddress,
    replyTo: opts.replyTo,
    subject: opts.subject,
    type: opts.type,
    teamCode: opts.teamCode,
    ticketId: opts.ticketId,
    provider,
    status,
    messageId,
    error,
    htmlBody: opts.logHtmlBody ?? opts.htmlBody,
    textBody: opts.logTextBody ?? opts.textBody,
    createdAt: new Date(),
  });

  return { status, provider, messageId, error };
}

export async function sendConfirmationTicketEmail(
  opts: SendTicketEmailOptions
): Promise<EmailDispatchResult> {
  const { db, participant, team, baseUrl, amountPaidLabel, paymentRef } = opts;
  const cfg = await getEffectiveIntegrations(db);

  const ticketUrl = `${baseUrl}/ticket/${encodeURIComponent(participant.ticketId)}?key=${encodeURIComponent(participant.qrSignature)}`;
  const dashboardUrl = `${baseUrl}/dashboard?team=${encodeURIComponent(team.teamCode)}&key=${encodeURIComponent(team.leaderAccessToken)}`;
  const joinUrl = `${baseUrl}/join/${encodeURIComponent(team.inviteToken)}`;
  const seatUnitPrice =
    team.paidSeats > 0 && team.totalPaidAmountInr > 0
      ? Math.max(1, Math.round(team.totalPaidAmountInr / team.paidSeats))
      : cfg.ticketPriceInr;
  const whatsappUrl = buildWhatsAppInviteUrl({
    baseUrl,
    team,
    unitPriceInr: seatUnitPrice,
  });
  const verifyPayload = `${baseUrl}/verify?ticket=${encodeURIComponent(participant.ticketId)}&sig=${encodeURIComponent(participant.qrSignature)}`;
  const qrBase64Png = await generateQrBase64Png(verifyPayload);

  const remainingSeats = Math.max(0, team.maxTeamSize - team.claimedSeats);
  const showLeaderInvite =
    participant.role === 'leader' && team.maxTeamSize > 1 && remainingSeats > 0;

  const subject = `[Ticket ${participant.ticketId}] Confirmed for ${EVENT_CONFIG.name} — Team ${team.teamName}`;

  const htmlBody = renderBrandedEmail({
    title: `${escapeHtml(EVENT_CONFIG.name)} — Official E-Ticket`,
    bodyHtml: `<p style="margin:0 0 12px;font-size:15px;">Namaste <strong>${escapeHtml(participant.fullName)}</strong>,</p>
              <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#524a40;">
                Your seat for <strong>${escapeHtml(EVENT_CONFIG.name)}</strong> is confirmed! Keep this email handy for check-in at Round 1 &amp; Round 2 in Ahmedabad.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FFF9F0;border:2px solid #E8D5B5;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td style="padding:18px;vertical-align:top;">
                    <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#C2410C;text-transform:uppercase;letter-spacing:1px;">Ticket ID</p>
                    <p style="margin:0 0 12px;font-size:18px;font-weight:800;color:#171717;">${escapeHtml(participant.ticketId)}</p>
                    <p style="margin:0 0 6px;font-size:13px;"><strong>Team:</strong> ${escapeHtml(team.teamName)} (<code>${escapeHtml(team.teamCode)}</code>)</p>
                    <p style="margin:0 0 6px;font-size:13px;"><strong>Role:</strong> ${participant.role === 'leader' ? (team.maxTeamSize === 1 ? 'Solo Participant' : 'Team Leader') : 'Team Member'} (Seat #${participant.seatNumber})</p>
                    <p style="margin:0 0 6px;font-size:13px;"><strong>Track:</strong> ${escapeHtml(team.trackTitle)}</p>
                    <p style="margin:0 0 6px;font-size:13px;"><strong>Fee Status:</strong> ${escapeHtml(amountPaidLabel)}</p>
                    <p style="margin:0;font-size:12px;color:#524a40;"><strong>Ref:</strong> ${escapeHtml(paymentRef)}</p>
                  </td>
                  <td width="150" align="center" style="padding:14px;vertical-align:middle;border-left:1px dashed #D4A853;">
                    <img src="cid:ticket-qr" alt="Ticket QR Code" width="128" height="128" style="display:block;border-radius:8px;border:1px solid #E8D5B5;" />
                    <p style="margin:6px 0 0;font-size:10px;color:#524a40;">Scan at Check-In</p>
                  </td>
                </tr>
              </table>

              <div style="text-align:center;margin-bottom:20px;">
                <a href="${escapeHtml(ticketUrl)}" style="display:inline-block;background:#F97316;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;border:2px solid #171717;">
                  Open Printable E-Ticket
                </a>
              </div>

              ${
                showLeaderInvite
                  ? `<div style="background:#FFEDD5;border:1px solid #F97316;border-radius:12px;padding:16px;margin-bottom:18px;">
                      <h2 style="margin:0 0 8px;font-size:15px;color:#C2410C;">Add Your Teammates (${remainingSeats} ${remainingSeats === 1 ? 'spot' : 'spots'} remaining)</h2>
                      <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#38332d;">
                        Share your invite link on WhatsApp so teammates can submit their details and claim their ticket:
                      </p>
                      <p style="margin:0 0 12px;font-size:12px;word-break:break-all;background:#ffffff;padding:8px 10px;border-radius:8px;border:1px solid #E8D5B5;">
                        ${escapeHtml(joinUrl)}
                      </p>
                      <a href="${escapeHtml(whatsappUrl)}" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 16px;border-radius:8px;margin-right:8px;">
                        Invite via WhatsApp
                      </a>
                      <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:#171717;color:#FFF9F0;text-decoration:none;font-weight:700;font-size:13px;padding:10px 16px;border-radius:8px;">
                        Team Dashboard
                      </a>
                    </div>`
                  : participant.role === 'leader'
                    ? `<div style="text-align:center;margin-bottom:16px;">
                        <a href="${escapeHtml(dashboardUrl)}" style="font-size:13px;font-weight:700;color:#C2410C;">Open Team Dashboard &rarr;</a>
                      </div>`
                    : ''
              }`,
    footerHtml: `Event Venue &amp; Dates: ${escapeHtml(cfg.venueText)} • ${escapeHtml(cfg.eventDatesText)}.<br />Questions? Reach ${escapeHtml(EVENT_CONFIG.contact.primaryName)} (${escapeHtml(EVENT_CONFIG.contact.phone)}).`,
  });

  const textBody = [
    `${EVENT_CONFIG.name} — Confirmation E-Ticket`,
    `Namaste ${participant.fullName},`,
    ``,
    `Ticket ID: ${participant.ticketId}`,
    `Team: ${team.teamName} (${team.teamCode})`,
    `Track: ${team.trackTitle}`,
    `Fee Status: ${amountPaidLabel}`,
    `Payment Reference: ${paymentRef}`,
    `View / Print E-Ticket: ${ticketUrl}`,
    showLeaderInvite ? `Invite Teammates Link: ${joinUrl}` : '',
    participant.role === 'leader' ? `Team Dashboard: ${dashboardUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await dispatchEmail({
    db,
    cfg,
    to: participant.email,
    subject,
    htmlBody,
    textBody,
    type: 'confirmation_ticket',
    teamCode: team.teamCode,
    ticketId: participant.ticketId,
    qrBase64Png,
  });

  await db.collection<ParticipantDoc>('participants').updateOne(
    { ticketId: participant.ticketId },
    {
      $set: {
        confirmationEmailSent: result.status === 'sent',
        confirmationEmailSentAt: result.status === 'sent' ? new Date() : null,
        confirmationEmailProvider: result.provider,
        confirmationEmailError: result.error || null,
        updatedAt: new Date(),
      },
    }
  );

  return result;
}

export async function sendLeaderMemberJoinedEmail(opts: {
  db: Db;
  team: TeamDoc;
  newMember: ParticipantDoc;
  baseUrl: string;
}): Promise<EmailDispatchResult> {
  const { db, team, newMember, baseUrl } = opts;
  const cfg = await getEffectiveIntegrations(db);
  const dashboardUrl = `${baseUrl}/dashboard?team=${encodeURIComponent(team.teamCode)}&key=${encodeURIComponent(team.leaderAccessToken)}`;
  const remaining = Math.max(0, team.maxTeamSize - team.claimedSeats);

  const subject = `[Team ${team.teamCode}] ${newMember.fullName} joined ${team.teamName}!`;
  const htmlBody = renderBrandedEmail({
    title: 'New Teammate Joined!',
    bodyHtml: `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;">
      Hi <strong>${escapeHtml(team.leader.name)}</strong>, <strong>${escapeHtml(newMember.fullName)}</strong> (${escapeHtml(newMember.organization)}) just joined team <strong>${escapeHtml(team.teamName)}</strong> (<code>${escapeHtml(team.teamCode)}</code>) for ${escapeHtml(EVENT_CONFIG.name)}.
    </p>
    <p style="margin:0 0 16px;font-size:14px;">
      <strong>Current Roster:</strong> ${team.claimedSeats} / ${team.maxTeamSize} members (${remaining} ${remaining === 1 ? 'slot' : 'slots'} open).
    </p>
    <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:#F97316;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:8px;border:2px solid #171717;">
      View Team Roster
    </a>`,
  });

  const textBody = `${newMember.fullName} joined ${team.teamName} (${team.teamCode}). Roster: ${team.claimedSeats}/${team.maxTeamSize}. Dashboard: ${dashboardUrl}`;

  return dispatchEmail({
    db,
    cfg,
    to: team.leader.email,
    subject,
    htmlBody,
    textBody,
    type: 'leader_member_joined',
    teamCode: team.teamCode,
    ticketId: newMember.ticketId,
  });
}

export async function sendSeatUpgradeEmail(opts: {
  db: Db;
  team: TeamDoc;
  seatsAdded: number;
  amountPaidInr: number;
  paymentRef: string;
  baseUrl: string;
}): Promise<EmailDispatchResult> {
  const { db, team, seatsAdded, amountPaidInr, paymentRef, baseUrl } = opts;
  const cfg = await getEffectiveIntegrations(db);
  const joinUrl = `${baseUrl}/join/${encodeURIComponent(team.inviteToken)}`;
  const dashboardUrl = `${baseUrl}/dashboard?team=${encodeURIComponent(team.teamCode)}&key=${encodeURIComponent(team.leaderAccessToken)}`;
  const remainingUnclaimed = Math.max(0, team.paidSeats - team.claimedSeats);

  const subject = `[Team ${team.teamCode}] ${seatsAdded} Extra ${seatsAdded === 1 ? 'Seat' : 'Seats'} Added for ${team.teamName}`;
  const htmlBody = renderBrandedEmail({
    title: 'Team Capacity Upgraded!',
    bodyHtml: `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;">
      Hi <strong>${escapeHtml(team.leader.name)}</strong>, your Razorpay payment of <strong>₹${amountPaidInr}</strong> (Ref: <code>${escapeHtml(paymentRef)}</code>) added <strong>${seatsAdded}</strong> extra pre-paid ${seatsAdded === 1 ? 'seat' : 'seats'} to team <strong>${escapeHtml(team.teamName)}</strong> (<code>${escapeHtml(team.teamCode)}</code>).
    </p>
    <p style="margin:0 0 12px;font-size:14px;line-height:1.5;">
      <strong>Updated Capacity:</strong> ${team.paidSeats} paid / ${team.maxTeamSize} max • ${remainingUnclaimed} open pre-paid ${remainingUnclaimed === 1 ? 'slot' : 'slots'} ready to claim.
    </p>
    <p style="margin:0 0 16px;font-size:12px;background:#FFF9F0;border:1px solid #E8D5B5;padding:10px;border-radius:8px;word-break:break-all;">
      Invite link: ${escapeHtml(joinUrl)}
    </p>
    <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:#F97316;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:8px;border:2px solid #171717;">
      Open Team Dashboard
    </a>`,
  });

  const textBody = `Team ${team.teamName} (${team.teamCode}) upgraded with ${seatsAdded} seat(s) for ₹${amountPaidInr} (Ref: ${paymentRef}). Invite link: ${joinUrl}. Dashboard: ${dashboardUrl}`;

  return dispatchEmail({
    db,
    cfg,
    to: team.leader.email,
    subject,
    htmlBody,
    textBody,
    type: 'seat_upgrade',
    teamCode: team.teamCode,
  });
}

export async function sendVolunteerApplicationReceivedEmail(opts: {
  db: Db;
  volunteer: VolunteerDoc;
  baseUrl: string;
}): Promise<EmailDispatchResult> {
  const { db, volunteer, baseUrl } = opts;
  const cfg = await getEffectiveIntegrations(db);
  const statusUrl = `${baseUrl}/volunteer/dashboard`;

  const subject = `[Application Received] ${EVENT_CONFIG.name} Volunteer Request (${volunteer.code})`;
  const htmlBody = renderBrandedEmail({
    title: 'Volunteer Application Received',
    bodyHtml: `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;">
      Namaste <strong>${escapeHtml(volunteer.name)}</strong>, we have received your application for <strong>${escapeHtml(volunteer.roleTitle)}</strong> (${escapeHtml(volunteer.organization)}).
    </p>
    <div style="background:#FFF9F0;border:1px solid #E8D5B5;border-radius:12px;padding:14px;margin:14px 0;">
      <p style="margin:0 0 6px;font-size:13px;"><strong>Requested Code:</strong> <code>${escapeHtml(volunteer.code)}</code></p>
      <p style="margin:0 0 6px;font-size:13px;"><strong>Status:</strong> Pending Admin Approval</p>
      <p style="margin:0;font-size:12px;color:#524a40;"><strong>Event Timing:</strong> ${escapeHtml(cfg.eventDatesText)} • ${escapeHtml(cfg.venueText)}</p>
    </div>
    <p style="margin:0 0 16px;font-size:13px;color:#524a40;line-height:1.5;">
      Once an organizer approves your application, your personalized referral link and downloadable QR code will unlock automatically inside your Volunteer Dashboard.
    </p>
    <a href="${escapeHtml(statusUrl)}" style="display:inline-block;background:#F97316;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:8px;border:2px solid #171717;">
      Check Application Status
    </a>`,
  });

  const textBody = `Application received for ${volunteer.name} (${volunteer.code}). Status: Pending Admin Approval. Event Timing: ${cfg.eventDatesText}. Check status: ${statusUrl}`;

  return dispatchEmail({
    db,
    cfg,
    to: volunteer.email,
    subject,
    htmlBody,
    textBody,
    type: 'volunteer_welcome',
  });
}

export async function sendVolunteerWelcomeEmail(opts: {
  db: Db;
  volunteer: VolunteerDoc;
  baseUrl: string;
}): Promise<EmailDispatchResult> {
  const { db, volunteer, baseUrl } = opts;
  const cfg = await getEffectiveIntegrations(db);
  const affiliateUrl = `${baseUrl}/r/${encodeURIComponent(volunteer.code)}`;
  const portalUrl = `${baseUrl}/volunteer/dashboard`;

  const subject = `[Approved: ${volunteer.code}] Your ${EVENT_CONFIG.name} Volunteer Dashboard & QR Code are Live`;
  const htmlBody = renderBrandedEmail({
    title: 'Welcome to the Volunteer Crew!',
    bodyHtml: `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;">
      Namaste <strong>${escapeHtml(volunteer.name)}</strong>, your volunteer application (<strong>${escapeHtml(volunteer.roleTitle)}</strong> — ${escapeHtml(volunteer.organization)}) has been <strong>approved</strong> for ${escapeHtml(EVENT_CONFIG.name)}!
    </p>
    <div style="background:#FFF9F0;border:1px solid #E8D5B5;border-radius:12px;padding:14px;margin:14px 0;">
      <p style="margin:0 0 6px;font-size:13px;"><strong>Your Coupon / Referral Code:</strong> <code>${escapeHtml(volunteer.code)}</code></p>
      <p style="margin:0 0 6px;font-size:12px;word-break:break-all;"><strong>Short Affiliate Link:</strong> ${escapeHtml(affiliateUrl)}</p>
      <p style="margin:0;font-size:12px;color:#524a40;"><strong>Event Timing:</strong> ${escapeHtml(cfg.eventDatesText)} • ${escapeHtml(cfg.venueText)}</p>
    </div>
    <p style="margin:0 0 16px;font-size:13px;color:#524a40;line-height:1.5;">
      Open your dedicated Volunteer Dashboard to download your personalized QR code, share your link, and track attributed teams and hackers live.
    </p>
    <a href="${escapeHtml(portalUrl)}" style="display:inline-block;background:#F97316;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:8px;border:2px solid #171717;">
      Open Volunteer Dashboard
    </a>`,
  });

  const textBody = `Approved! Welcome ${volunteer.name}! Code: ${volunteer.code}. Affiliate link: ${affiliateUrl}. Dashboard: ${portalUrl}`;

  return dispatchEmail({
    db,
    cfg,
    to: volunteer.email,
    subject,
    htmlBody,
    textBody,
    type: 'volunteer_welcome',
  });
}

export async function sendAdminTestEmail(
  db: Db,
  toEmail: string,
  baseUrl: string
): Promise<EmailDispatchResult> {
  const cfg = await getEffectiveIntegrations(db);
  const subject = `[Test] ${EVENT_CONFIG.name} Email Transport Check`;
  const htmlBody = renderBrandedEmail({
    title: `${escapeHtml(EVENT_CONFIG.name)} Email Connected!`,
    bodyHtml: `<p style="margin:0;font-size:14px;line-height:1.6;">This test email confirms your confirmation-ticket mailer is working for <strong>${escapeHtml(baseUrl)}</strong>.</p>`,
  });
  const textBody = `${EVENT_CONFIG.name} test email succeeded for ${baseUrl}.`;

  return dispatchEmail({
    db,
    cfg,
    to: toEmail,
    subject,
    htmlBody,
    textBody,
    type: 'test_email',
  });
}

export async function sendCustomAdminEmail(opts: {
  db: Db;
  fromEmail: string;
  fromName: string;
  replyTo?: string;
  recipients: string[];
  subject: string;
  messageText: string;
}): Promise<EmailDispatchResult> {
  const { db, fromEmail, fromName, replyTo, recipients, subject, messageText } =
    opts;
  const cfg = await getEffectiveIntegrations(db);
  const safeDisplayName = fromName.replace(/[\r\n<>"]/g, '').trim();
  const formattedFrom = safeDisplayName
    ? `${safeDisplayName} <${fromEmail}>`
    : fromEmail;

  const escapedParagraphs = messageText
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#171717;">${escapeHtml(block).replace(/\n/g, '<br />')}</p>`
    )
    .join('\n              ');

  const htmlBody = renderBrandedEmail({
    title: escapeHtml(EVENT_CONFIG.name),
    bodyHtml: escapedParagraphs,
    footerHtml: `Sent by <strong>${escapeHtml(safeDisplayName || EVENT_CONFIG.name)}</strong> (${escapeHtml(fromEmail)})<br />Reply directly to this email to reach our organizing team.`,
  });

  const textBody = `${messageText}\n\n—\n${safeDisplayName || EVENT_CONFIG.name} (${fromEmail})`;
  const isBatch = recipients.length > 1;

  return dispatchEmail({
    db,
    cfg,
    from: formattedFrom,
    replyTo: replyTo || fromEmail,
    to: isBatch ? fromEmail : recipients[0],
    bcc: isBatch ? recipients : undefined,
    subject,
    htmlBody,
    textBody,
    type: 'custom_email',
  });
}

export async function sendAuthOtpEmail(opts: {
  db: Db;
  to: string;
  name?: string;
  code: string;
  purpose: 'signup' | 'reset' | 'volunteer_login';
  expiresMinutes?: number;
}): Promise<EmailDispatchResult> {
  const { db, to, name, code, purpose, expiresMinutes = 10 } = opts;
  const cfg = await getEffectiveIntegrations(db);
  const greetingName = name?.trim() || 'Builder';
  const isReset = purpose === 'reset';
  const isVolunteerLogin = purpose === 'volunteer_login';
  const subject = isVolunteerLogin
    ? `Volunteer Login Code — ${EVENT_CONFIG.name}`
    : isReset
      ? `Reset Password Code — ${EVENT_CONFIG.name}`
      : `Verify Your Email — ${EVENT_CONFIG.name}`;
  const headline = isVolunteerLogin
    ? 'Volunteer Dashboard Login Code'
    : isReset
      ? 'Password Reset Verification Code'
      : 'Verify Your Email Address';
  const intro = isVolunteerLogin
    ? `Use the 6-digit code below to sign in to your ${EVENT_CONFIG.name} Volunteer Dashboard.`
    : isReset
      ? `Use the 6-digit code below to reset your ${EVENT_CONFIG.name} account password.`
      : `Welcome to ${EVENT_CONFIG.name}! Use the 6-digit code below to verify your email and activate your free Hacker Portal account.`;

  const makeBodyHtml = (displayCode: string) => `
    <p style="margin:0 0 12px;font-size:15px;">Hi <strong>${escapeHtml(greetingName)}</strong>,</p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#333;">${escapeHtml(intro)}</p>
    <div style="margin:20px 0;padding:18px;background:#FFF9F0;border:2px dashed #F97316;border-radius:12px;text-align:center;">
      <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9A3412;">One-Time Verification Code</p>
      <p style="margin:0;font-family:monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#171717;">${escapeHtml(displayCode)}</p>
    </div>
    <p style="margin:0 0 8px;font-size:13px;color:#524a40;">This code expires in <strong>${expiresMinutes} minutes</strong> and can only be used once.</p>
    <p style="margin:0;font-size:12px;color:#78716c;">If you didn&apos;t request this code, you can safely ignore this email.</p>
  `;

  const htmlBody = renderBrandedEmail({
    title: headline,
    bodyHtml: makeBodyHtml(code),
    footerHtml: `Sent automatically by <strong>${escapeHtml(EVENT_CONFIG.name)}</strong>. Never share your verification code with anyone.`,
  });
  const logHtmlBody = renderBrandedEmail({
    title: headline,
    bodyHtml: makeBodyHtml('••••••'),
    footerHtml: `Sent automatically by <strong>${escapeHtml(EVENT_CONFIG.name)}</strong>. OTP redacted from logs for security.`,
  });

  const textBody = `Hi ${greetingName},\n\n${intro}\n\nYour 6-digit code: ${code}\n\nExpires in ${expiresMinutes} minutes. Never share this code with anyone.`;
  const logTextBody = `Hi ${greetingName},\n\n${intro}\n\nYour 6-digit code: [REDACTED]\n\nExpires in ${expiresMinutes} minutes.`;

  return dispatchEmail({
    db,
    cfg,
    from:
      process.env.OTP_EMAIL_FROM?.trim() ||
      `Amdavad Hacks 2027 <team@amdavadhacks.com>`,
    replyTo: 'team@amdavadhacks.com',
    to,
    subject,
    htmlBody,
    textBody,
    logHtmlBody,
    logTextBody,
    type: 'auth_otp',
  });
}
