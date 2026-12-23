'use client';
import { ReactLenis } from 'lenis/react';
import { usePathname } from 'next/navigation';

import WebMcpProvider from '../agent/webmcp-provider';
import Footer from '../marginals/footer';
import Navbar from '../marginals/navbar';

function HOC({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const useSmoothScroll = pathname === '/';

  return (
    <>
      <WebMcpProvider />
      <Navbar />
      {useSmoothScroll ? (
        <ReactLenis
          root
          options={{
            lerp: 0.14,
            duration: 0.8,
            wheelMultiplier: 1.05,
            touchMultiplier: 1.2,
            smoothWheel: true,
          }}
        >
          {children}
        </ReactLenis>
      ) : (
        children
      )}
      <Footer />
    </>
  );
}

export default HOC;
