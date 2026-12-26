import { Db } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import {
  createSignedSessionToken,
  generateSecureToken,
  sha256Hex,
  signJwtHs256,
  verifyJwtHs256,
  verifySignedSessionToken,
} from '@/lib/crypto-utils';
import { getSigningSecret } from '@/lib/settings';
import type { TeamDoc } from '@/types/registration';

export const LEADER_COOKIE_NAME = 'ah27_leader_session';
export const PENDING_ORDER_COOKIE_NAME = 'ah27_pending_order';
export const TICKET_COOKIE_NAME = 'ah27_ticket_session';
export const VOLUNTEER_COOKIE_NAME = 'ah27_volunteer_session';
export const USER_COOKIE_NAME = 'ah27_user_session';
export const ACCESS_JWT_COOKIE_NAME = 'ah27_access_jwt';
export const REFRESH_TOKEN_COOKIE_NAME = 'ah27_refresh_token';
export const UI_AUTH_HINT_COOKIE_NAME = 'ah27_ui_auth';
export const REFERRAL_ATTRIBUTION_COOKIE_NAME = 'ah27_ref';

export const ACCESS_JWT_TTL_SEC = 60 * 60 * 2; // 2 hours
export const REFRESH_TOKEN_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

export interface AuthSessionDoc {
  tokenHash: string;
  sessionId: string;
  email: string;
  role: 'participant_user';
  leaderTeamCode: string | null;
  userAgent: string;
  createdAt: Date;
  lastUsedAt: Date;
  expiresAt: Date;
  revokedAt?: Date | null;
}

export function isHttpsRequest(req: NextRequest): boolean {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://')
  ) {
    return true;
  }
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim() === 'https';
  }
  return req.nextUrl?.protocol === 'https:';
}

export function hasAnyUserAuthCookie(cookies: {
  get(name: string): { value: string } | undefined;
}): boolean {
  return Boolean(
    cookies.get(ACCESS_JWT_COOKIE_NAME)?.value ||
    cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value ||
    cookies.get(USER_COOKIE_NAME)?.value
  );
}

/**
 * Sets two HttpOnly session cookies for persistent, revocable authentication:
 * 1) `ah27_access_jwt`: Short-lived RFC 7519 HS256 JWT (2h)
 * 2) `ah27_refresh_token`: Long-lived rotating CSPRNG token (30d, SHA-256 hashed in MongoDB)
 * Also clears legacy `ah27_user_session` and updates the non-sensitive `ah27_ui_auth`
 * display hint cookie so the navbar can show "My Dashboard" / "My Portal" immediately.
 */
export async function issueUserAuthCookies(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  params: {
    email: string;
    leaderTeamCode: string | null;
    existingSessionId?: string;
  }
): Promise<void> {
  const email = params.email.trim().toLowerCase();
  const leaderTeamCode = params.leaderTeamCode
    ? params.leaderTeamCode.toUpperCase()
    : null;
  const sessionId = params.existingSessionId || generateSecureToken(16);
  const refreshRaw = generateSecureToken(32);
  const refreshHash = await sha256Hex(refreshRaw);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + REFRESH_TOKEN_TTL_SEC * 1000);
  const userAgent = (req.headers.get('user-agent') || '').slice(0, 240);
  const secure = isHttpsRequest(req);

  const secret = await getSigningSecret(db);
  const [accessJwt] = await Promise.all([
    signJwtHs256(
      secret,
      {
        sub: email,
        role: 'participant_user',
        sid: sessionId,
        teamCode: leaderTeamCode,
      },
      ACCESS_JWT_TTL_SEC
    ),
    db.collection<AuthSessionDoc>('auth_sessions').insertOne({
      tokenHash: refreshHash,
      sessionId,
      email,
      role: 'participant_user',
      leaderTeamCode,
      userAgent,
      createdAt: now,
      lastUsedAt: now,
      expiresAt,
      revokedAt: null,
    }),
  ]);

  res.cookies.set(ACCESS_JWT_COOKIE_NAME, accessJwt, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: ACCESS_JWT_TTL_SEC,
  });

  res.cookies.set(REFRESH_TOKEN_COOKIE_NAME, refreshRaw, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: REFRESH_TOKEN_TTL_SEC,
  });

  // Also keep legacy signed user cookie in sync during rollout, expires cleanly with refresh window
  const legacyToken = await createSignedSessionToken(
    secret,
    { role: 'participant_user', email },
    REFRESH_TOKEN_TTL_SEC
  );
  res.cookies.set(USER_COOKIE_NAME, legacyToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: REFRESH_TOKEN_TTL_SEC,
  });

  // Non-sensitive UI hint ONLY (never trusted for authorization!)
  res.cookies.set(
    UI_AUTH_HINT_COOKIE_NAME,
    leaderTeamCode ? 'leader' : 'user',
    {
      httpOnly: false,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: REFRESH_TOKEN_TTL_SEC,
    }
  );

  if (leaderTeamCode) {
    await setSignedLeaderCookie(req, res, db, leaderTeamCode);
  }
}

export async function refreshUserSessionCookies(
  req: NextRequest,
  res: NextResponse,
  db: Db
): Promise<{
  ok: true;
  email: string;
  leaderTeamCode: string | null;
} | null> {
  const rawRefresh = req.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value?.trim();
  if (!rawRefresh || rawRefresh.length < 24) return null;

  const tokenHash = await sha256Hex(rawRefresh);
  const now = new Date();
  const sessions = db.collection<AuthSessionDoc>('auth_sessions');

  // Atomically consume old refresh token (single-use rotation prevents replay attacks)
  const existing = await sessions.findOneAndUpdate(
    {
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        revokedAt: now,
        lastUsedAt: now,
      },
    },
    { returnDocument: 'before' }
  );

  if (!existing) return null;

  const matchingTeam = await db
    .collection<TeamDoc>('teams')
    .findOne({ 'leader.email': existing.email, status: 'confirmed' });
  const leaderTeamCode = matchingTeam?.teamCode || null;

  clearLeaderAndCheckoutCookies(req, res);
  await issueUserAuthCookies(req, res, db, {
    email: existing.email,
    leaderTeamCode,
    existingSessionId: existing.sessionId,
  });

  return { ok: true, email: existing.email, leaderTeamCode };
}

export async function revokeUserAuthSession(
  req: NextRequest,
  res: NextResponse,
  db?: Db
): Promise<void> {
  const rawRefresh = req.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value?.trim();
  if (db && rawRefresh && rawRefresh.length >= 24) {
    const tokenHash = await sha256Hex(rawRefresh);
    const now = new Date();
    const doc = await db
      .collection<AuthSessionDoc>('auth_sessions')
      .findOne({ tokenHash }, { projection: { sessionId: 1 } });
    if (doc?.sessionId) {
      await db
        .collection<AuthSessionDoc>('auth_sessions')
        .updateMany(
          { sessionId: doc.sessionId, revokedAt: null },
          { $set: { revokedAt: now } }
        );
    } else {
      await db
        .collection<AuthSessionDoc>('auth_sessions')
        .updateOne({ tokenHash }, { $set: { revokedAt: now } });
    }
  }

  const opts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 0,
  };
  res.cookies.set(ACCESS_JWT_COOKIE_NAME, '', opts);
  res.cookies.set(REFRESH_TOKEN_COOKIE_NAME, '', opts);
  res.cookies.set(USER_COOKIE_NAME, '', opts);
  res.cookies.set(UI_AUTH_HINT_COOKIE_NAME, '', { ...opts, httpOnly: false });
  clearLeaderAndCheckoutCookies(req, res);
}

export async function revokeAllUserSessions(
  db: Db,
  email: string
): Promise<void> {
  await db
    .collection<AuthSessionDoc>('auth_sessions')
    .updateMany(
      { email: email.trim().toLowerCase(), revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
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
    60 * 60 * 24 * 30
  );
  res.cookies.set(LEADER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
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

/**
 * Legacy helper alias kept for compatibility; delegates to `issueUserAuthCookies`
 * when issuing a new dual-cookie JWT + refresh session.
 */
export async function setSignedUserCookie(
  req: NextRequest,
  res: NextResponse,
  db: Db,
  email: string,
  leaderTeamCode: string | null = null
): Promise<void> {
  await issueUserAuthCookies(req, res, db, { email, leaderTeamCode });
}

export async function getVerifiedUserEmail(
  req: NextRequest,
  db: Db
): Promise<string | null> {
  const secret = await getSigningSecret(db);

  // 1) Prefer standards-compliant HS256 access JWT cookie
  const jwtCookie = req.cookies.get(ACCESS_JWT_COOKIE_NAME)?.value;
  if (jwtCookie) {
    const claims = await verifyJwtHs256(secret, jwtCookie);
    if (claims?.role === 'participant_user' && typeof claims.sub === 'string') {
      return claims.sub.trim().toLowerCase();
    }
  }

  // 2) Fallback: check active (non-revoked, unexpired) refresh session in DB
  const rawRefresh = req.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value?.trim();
  if (rawRefresh && rawRefresh.length >= 24) {
    const tokenHash = await sha256Hex(rawRefresh);
    const session = await db
      .collection<AuthSessionDoc>('auth_sessions')
      .findOne(
        {
          tokenHash,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { projection: { email: 1 } }
      );
    if (session?.email) {
      return session.email.trim().toLowerCase();
    }
  }

  // 3) Legacy fallback cookie so already-signed-in users stay signed in seamlessly
  const legacyToken = req.cookies.get(USER_COOKIE_NAME)?.value;
  if (!legacyToken) return null;
  const payload = await verifySignedSessionToken<{
    role?: string;
    email?: string;
  }>(secret, legacyToken);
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
    60 * 60 * 24 * 30
  );
  res.cookies.set(VOLUNTEER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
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
