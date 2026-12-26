'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { readCookieConsent } from '@/components/ui/cookie-consent';
import { initFirebaseAnalytics } from '@/lib/firebase-client';

export default function ConsentAnalytics({
  gaMeasurementId,
}: {
  gaMeasurementId?: string;
}) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    setAllowed(readCookieConsent() === 'all');
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      setAllowed(detail === 'all');
    };
    window.addEventListener('ah27-cookie-consent-changed', onChange);
    return () => {
      window.removeEventListener('ah27-cookie-consent-changed', onChange);
    };
  }, []);

  useEffect(() => {
    if (allowed) {
      void initFirebaseAnalytics();
    }
  }, [allowed]);

  if (!allowed || !gaMeasurementId) return null;

  return (
    <>
      <Script
        async
        src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaMeasurementId}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
