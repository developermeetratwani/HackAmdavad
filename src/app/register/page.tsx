import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { RegisterClient } from '@/components/pages/register-client';
import { JsonLd } from '@/components/seo/JsonLd';
import { createPageMetadata } from '@/config/seo';
import { REFERRAL_ATTRIBUTION_COOKIE_NAME } from '@/lib/leader-auth';
import { buildSubpageJsonLd } from '@/lib/schema';

const pageTitle = 'Register Your Team (₹150 / Person)';
const pageDescription =
  'Register solo or as a team of up to 4 builders for Amdavad Hacks 2027. ₹150 per person via PhonePe with instant QR ticket confirmation and WhatsApp teammate invites.';

export const metadata: Metadata = createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/register',
  keywords: [
    'Amdavad Hacks registration',
    'register hackathon Ahmedabad',
    'Amdavad Hacks ticket PhonePe',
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

  return (
    <>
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
      />
    </>
  );
}
