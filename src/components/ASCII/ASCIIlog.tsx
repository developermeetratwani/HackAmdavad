'use client';

import { useEffect } from 'react';

export default function AsciiLogger() {
  useEffect(() => {
    console.info(
      '%cHACKS AMDAVAD 2027 — Where Heritage Meets Innovation. From Amdavad to the World.',
      'color: #F97316; font-weight: bold; font-size: 14px;'
    );
  }, []);

  return null;
}
