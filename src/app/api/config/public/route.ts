import { NextRequest, NextResponse } from 'next/server';
import { readPublicFirebaseWebConfig } from '@/lib/firebase-config';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { DEFAULT_PRIZE_POOL_LABEL } from '@/lib/prize-pool';
import { inferRazorpayEnv } from '@/lib/razorpay';
import { getEffectiveIntegrations } from '@/lib/settings';
import { MAX_TEAM_SIZE, TICKET_PRICE_INR } from '@/types/registration';

export async function GET(req: NextRequest) {
  try {
    const firebaseWebConfig = readPublicFirebaseWebConfig();
    if (req.nextUrl.searchParams.get('only') === 'firebase') {
      return NextResponse.json(
        { ok: true, firebaseWebConfig },
        {
          headers: {
            'Cache-Control': 'public, max-age=3600, s-maxage=86400',
          },
        }
      );
    }

    if (!process.env.MONGODB_URI) {
      const publicKeyId =
        process.env.RAZORPAY_KEY_ID?.trim() ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
        '';
      return NextResponse.json({
        ok: true,
        registrationOpen: true,
        allowVolunteerSelfSignup: true,
        ticketPriceInr: TICKET_PRICE_INR,
        maxTeamSize: MAX_TEAM_SIZE,
        paymentMode: 'razorpay',
        razorpayEnv: inferRazorpayEnv(publicKeyId),
        razorpayKeyId: publicKeyId,
        firebaseWebConfig,
        eventDatesText:
          'Round 1 (Online): 17–18 April 2027 • Round 2 (Onsite): Coming Soon',
        venueText:
          'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
        prizePoolLabel: DEFAULT_PRIZE_POOL_LABEL,
      });
    }

    const data = await withMongoDb(getDatabaseName(), async (db) => {
      const cfg = await getEffectiveIntegrations(db);
      return {
        ok: true,
        registrationOpen: cfg.registrationOpen,
        allowVolunteerSelfSignup: cfg.allowVolunteerSelfSignup,
        ticketPriceInr: cfg.ticketPriceInr,
        maxTeamSize: cfg.maxTeamSize,
        paymentMode: cfg.paymentMode,
        razorpayEnv: cfg.razorpayEnv,
        razorpayKeyId: cfg.razorpayKeyId,
        firebaseWebConfig,
        eventDatesText: cfg.eventDatesText,
        venueText: cfg.venueText,
        prizePoolLabel: cfg.prizePoolLabel,
      };
    });

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    console.error('Public config error:', err);
    return NextResponse.json(
      { error: 'Unable to load registration configuration.' },
      { status: 500 }
    );
  }
}
