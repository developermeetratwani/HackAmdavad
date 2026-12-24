import { NextResponse } from 'next/server';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { inferRazorpayEnv } from '@/lib/razorpay';
import { getEffectiveIntegrations } from '@/lib/settings';
import { MAX_TEAM_SIZE, TICKET_PRICE_INR } from '@/types/registration';

export async function GET() {
  try {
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
        eventDatesText: 'Coming Soon (2-Stage Hybrid Hackathon)',
        venueText:
          'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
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
        eventDatesText: cfg.eventDatesText,
        venueText: cfg.venueText,
      };
    });

    return NextResponse.json(data);
  } catch (err) {
    console.error('Public config error:', err);
    return NextResponse.json(
      { error: 'Unable to load registration configuration.' },
      { status: 500 }
    );
  }
}
