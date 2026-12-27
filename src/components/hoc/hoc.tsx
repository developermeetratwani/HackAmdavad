'use client';
import dynamic from 'next/dynamic';

import Footer from '../marginals/footer';
import Navbar from '../marginals/navbar';
import { PrizePoolProvider } from '../providers/prize-pool-provider';
import CookieConsentBanner from '../ui/cookie-consent';

const WebMcpProvider = dynamic(() => import('../agent/webmcp-provider'), {
  ssr: false,
});

const ConsentAnalytics = dynamic(
  () => import('../analytics/consent-analytics'),
  { ssr: false }
);

function HOC({
  children,
  gaMeasurementId,
}: {
  children: React.ReactNode;
  gaMeasurementId?: string;
}) {
  return (
    <PrizePoolProvider>
      <WebMcpProvider />
      <ConsentAnalytics gaMeasurementId={gaMeasurementId} />
      <Navbar />
      {children}
      <Footer />
      <CookieConsentBanner />
    </PrizePoolProvider>
  );
}

export default HOC;
