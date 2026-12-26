import { NextResponse } from 'next/server';

/**
 * Deprecated legacy lookup endpoint disabled for security:
 * authenticating via a 4-digit phone suffix previously allowed team-member
 * lookup to mint leader-level cookies. Use /login (Google, GitHub, or
 * Email + Password) to access /dashboard and /portal securely.
 */
export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      error:
        'Legacy Team Code + 4-digit lookup has been retired for security. Please sign in at /login with Google, GitHub, or your Email & Password.',
    },
    { status: 410 }
  );
}
