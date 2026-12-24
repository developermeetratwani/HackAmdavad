'use client';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

import Footer from '../marginals/footer';
import Navbar from '../marginals/navbar';

const WebMcpProvider = dynamic(() => import('../agent/webmcp-provider'), {
  ssr: false,
});

const FirebaseAnalyticsProvider = dynamic(
  () => import('../analytics/firebase-analytics-provider'),
  { ssr: false }
);

const LenisRoot = dynamic(
  () => import('lenis/react').then((m) => m.ReactLenis),
  { ssr: false }
);

function HOC({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const useSmoothScroll = pathname === '/';

  return (
    <>
      <WebMcpProvider />
      <FirebaseAnalyticsProvider />
      <Navbar />
      {useSmoothScroll && (
        <LenisRoot
          root
          options={{
            lerp: 0.095,
            duration: 1.05,
            wheelMultiplier: 1.0,
            touchMultiplier: 1.15,
            smoothWheel: true,
          }}
        />
      )}
      {children}
      <Footer />
    </>
  );
}

export default HOC;
