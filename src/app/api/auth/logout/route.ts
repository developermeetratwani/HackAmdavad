import { NextRequest, NextResponse } from 'next/server';
import {
  clearLeaderAndCheckoutCookies,
  isHttpsRequest,
  USER_COOKIE_NAME,
} from '@/lib/leader-auth';

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true, authenticated: false });
  res.cookies.set(USER_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 0,
  });
  clearLeaderAndCheckoutCookies(req, res);
  return res;
}
