import { Db } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import {
  createSignedSessionToken,
  verifySignedSessionToken,
} from '@/lib/crypto-utils';
import { getSigningSecret } from '@/lib/settings';

export const LEADER_COOKIE_NAME = 'ah27_leader_session';
export const PENDING_ORDER_COOKIE_NAME = 'ah27_pending_order';
export const TICKET_COOKIE_NAME = 'ah27_ticket_session';
export const VOLUNTEER_COOKIE_NAME = 'ah27_volunteer_session';
export const USER_COOKIE_NAME = 'ah27_user_session';
export const REFERRAL_ATTRIBUTION_COOKIE_NAME = 'ah27_ref';

export function isHttpsRequest(req: NextRequest): boolean {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim() === 'https';
  }
  if (req.nextUrl?.protocol === 'https:') {
    return true;
  }
  return Boolean(process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://'));
}

export async function setSignedLeaderCookie(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  teamCode: string
): Promise<void> {
  const secret = await getSigningSecret(db);
  const token = await createSignedSessionToken(
    secret,
    { role: 'leader', teamCode: teamCode.toUpperCase() },
    60 * 60 * 24 * 14
  );
  res.cookies.set(LEADER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function getVerifiedLeaderSessionTeam(
  req: NextRequest,
  db: Db
): Promise<string | null> {
  const token = req.cookies.get(LEADER_COOKIE_NAME)?.value;
  if (!token) return null;
  const secret = await getSigningSecret(db);
  const payload = await verifySignedSessionToken<{
    role?: string;
    teamCode?: string;
  }>(secret, token);
  if (payload?.role !== 'leader' || !payload.teamCode) return null;
  return payload.teamCode.toUpperCase();
}

export async function addPendingOrderToCookie(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  merchantOrderId: string
): Promise<void> {
  const secret = await getSigningSecret(db);
  const existingToken = req.cookies.get(PENDING_ORDER_COOKIE_NAME)?.value;
  const existing = await verifySignedSessionToken<{
    orderIds?: string[];
  }>(secret, existingToken);
  const orderIds = Array.from(
    new Set([...(existing?.orderIds || []).slice(-9), merchantOrderId])
  );
  const token = await createSignedSessionToken(
    secret,
    { role: 'checkout_owner', orderIds },
    60 * 60 * 2
  );
  res.cookies.set(PENDING_ORDER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 2,
  });
}

export async function isPendingOrderOwner(
  req: NextRequest,
  db: Db,
  merchantOrderId: string
): Promise<boolean> {
  const token = req.cookies.get(PENDING_ORDER_COOKIE_NAME)?.value;
  if (!token) return false;
  const secret = await getSigningSecret(db);
  const payload = await verifySignedSessionToken<{
    role?: string;
    orderIds?: string[];
  }>(secret, token);
  return (
    payload?.role === 'checkout_owner' &&
    Array.isArray(payload.orderIds) &&
    payload.orderIds.includes(merchantOrderId)
  );
}

export async function addTicketToSessionCookie(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  ticketId: string
): Promise<void> {
  const secret = await getSigningSecret(db);
  const existingToken = req.cookies.get(TICKET_COOKIE_NAME)?.value;
  const existing = await verifySignedSessionToken<{
    ticketIds?: string[];
  }>(secret, existingToken);
  const ticketIds = Array.from(
    new Set([...(existing?.ticketIds || []).slice(-14), ticketId.toUpperCase()])
  );
  const token = await createSignedSessionToken(
    secret,
    { role: 'ticket_holder', ticketIds },
    60 * 60 * 24 * 30
  );
  res.cookies.set(TICKET_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function hasTicketSessionAccess(
  req: NextRequest,
  db: Db,
  ticketId: string
): Promise<boolean> {
  const token = req.cookies.get(TICKET_COOKIE_NAME)?.value;
  if (!token) return false;
  const secret = await getSigningSecret(db);
  const payload = await verifySignedSessionToken<{
    role?: string;
    ticketIds?: string[];
  }>(secret, token);
  return (
    payload?.role === 'ticket_holder' &&
    Array.isArray(payload.ticketIds) &&
    payload.ticketIds.includes(ticketId.toUpperCase())
  );
}

export function clearLeaderAndCheckoutCookies(
  req: NextRequest,
  res: NextResponse
): void {
  const opts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 0,
  };
  res.cookies.set(LEADER_COOKIE_NAME, '', opts);
  res.cookies.set(PENDING_ORDER_COOKIE_NAME, '', opts);
  res.cookies.set(TICKET_COOKIE_NAME, '', opts);
}

export async function setSignedUserCookie(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  email: string
): Promise<void> {
  const secret = await getSigningSecret(db);
  const token = await createSignedSessionToken(
    secret,
    { role: 'participant_user', email: email.trim().toLowerCase() },
    60 * 60 * 24 * 30
  );
  res.cookies.set(USER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getVerifiedUserEmail(
  req: NextRequest,
  db: Db
): Promise<string | null> {
  const token = req.cookies.get(USER_COOKIE_NAME)?.value;
  if (!token) return null;
  const secret = await getSigningSecret(db);
  const payload = await verifySignedSessionToken<{
    role?: string;
    email?: string;
  }>(secret, token);
  if (payload?.role !== 'participant_user' || !payload.email) return null;
  return payload.email.trim().toLowerCase();
}

export async function setSignedVolunteerCookie(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  volunteerCode: string
): Promise<void> {
  const secret = await getSigningSecret(db);
  const token = await createSignedSessionToken(
    secret,
    { role: 'volunteer', code: volunteerCode.toUpperCase() },
    60 * 60 * 24 * 14
  );
  res.cookies.set(VOLUNTEER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function getVerifiedVolunteerCode(
  req: NextRequest,
  db: Db
): Promise<string | null> {
  const token = req.cookies.get(VOLUNTEER_COOKIE_NAME)?.value;
  if (!token) return null;
  const secret = await getSigningSecret(db);
  const payload = await verifySignedSessionToken<{
    role?: string;
    code?: string;
  }>(secret, token);
  if (payload?.role !== 'volunteer' || !payload.code) return null;
  return payload.code.toUpperCase();
}
