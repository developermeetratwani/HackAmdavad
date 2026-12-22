'use client';
import { ReactLenis } from 'lenis/react';

import Footer from '../marginals/footer';
import Navbar from '../marginals/navbar';

function HOC({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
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
      <Footer />
    </>
  );
}

export default HOC;
