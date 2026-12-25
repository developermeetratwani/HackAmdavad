import { NextResponse } from 'next/server';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { inferRazorpayEnv } from '@/lib/razorpay';
import { getEffectiveIntegrations } from '@/lib/settings';
import { MAX_TEAM_SIZE, TICKET_PRICE_INR } from '@/types/registration';

function readPublicFirebaseWebConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '';
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '';
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '';
  const storageBucket =
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '';
  const messagingSenderId =
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '';
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '';
  const measurementId =
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim() || '';

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    measurementId,
  };
}

export async function GET() {
  try {
    const firebaseWebConfig = readPublicFirebaseWebConfig();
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
        firebaseWebConfig,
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
