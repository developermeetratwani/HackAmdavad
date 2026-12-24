import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Script from 'next/script';
import { RegisterClient } from '@/components/pages/register-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { REFERRAL_ATTRIBUTION_COOKIE_NAME } from '@/lib/leader-auth';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { buildSubpageJsonLd } from '@/lib/schema';
import { getEffectiveIntegrations } from '@/lib/settings';

export const dynamic = 'force-dynamic';

const pageTitle = 'Register Your Team (₹99 / Person)';
const pageDescription =
  'Register solo or as a team (1–4) for our India-wide online hackathon qualifier & Ahmedabad finale. ₹99/person via Razorpay with instant QR tickets.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/register',
  keywords: [
    'Online Hackathon India registration',
    'Amdavad Hacks 2027 registration',
    'College Hackathon India register',
    'Ahmedabad Hackathon 2027 tickets',
  ],
});

export default async function RegisterPage(props: {
  searchParams: Promise<{ track?: string; ref?: string }>;
}) {
  const sp = await props.searchParams;
  const cookieStore = await cookies();
  const refFromCookie =
    cookieStore.get(REFERRAL_ATTRIBUTION_COOKIE_NAME)?.value || '';
  const initialReferralCode = (sp.ref || refFromCookie || '')
    .trim()
    .toUpperCase();

  let initialRegistrationOpen = true;
  if (process.env.MONGODB_URI) {
    try {
      initialRegistrationOpen = await withMongoDb(
        getDatabaseName(),
        async (db) => {
          const cfg = await getEffectiveIntegrations(db);
          return cfg.registrationOpen;
        }
      );
    } catch (err) {
      console.error('RegisterPage config lookup failed:', err);
      initialRegistrationOpen = false;
    }
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
      />
      <JsonLd
        data={buildSubpageJsonLd({
          path: '/register',
          title: pageTitle,
          description: pageDescription,
          breadcrumbName: 'Register',
        })}
      />
      <RegisterClient
        initialTrackId={sp.track || ''}
        initialReferralCode={initialReferralCode}
        initialRegistrationOpen={initialRegistrationOpen}
      />
    </>
  );
}
