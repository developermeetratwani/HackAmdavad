'use client';
import dynamic from 'next/dynamic';

import Footer from '../marginals/footer';
import Navbar from '../marginals/navbar';

const WebMcpProvider = dynamic(() => import('../agent/webmcp-provider'), {
  ssr: false,
});

const FirebaseAnalyticsProvider = dynamic(
  () => import('../analytics/firebase-analytics-provider'),
  { ssr: false }
);

function HOC({ children }: { children: React.ReactNode }) {
  return (
    <>
      <WebMcpProvider />
      <FirebaseAnalyticsProvider />
      <Navbar />
      {children}
      <Footer />
    </>
  );
}

export default HOC;
