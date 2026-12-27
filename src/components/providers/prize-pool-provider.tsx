'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  DEFAULT_PRIZE_POOL_LABEL,
  normalizePrizePoolLabel,
} from '@/lib/prize-pool';

interface PrizePoolContextValue {
  prizePoolLabel: string;
  setPrizePoolLabel: (value: string) => void;
  refreshPrizePool: () => Promise<void>;
}

const PrizePoolContext = createContext<PrizePoolContextValue>({
  prizePoolLabel: DEFAULT_PRIZE_POOL_LABEL,
  setPrizePoolLabel: () => {},
  refreshPrizePool: async () => {},
});

export function PrizePoolProvider({
  children,
  initialLabel = DEFAULT_PRIZE_POOL_LABEL,
}: {
  children: React.ReactNode;
  initialLabel?: string;
}) {
  const [prizePoolLabel, setPrizePoolState] = useState(() =>
    normalizePrizePoolLabel(initialLabel)
  );

  const setPrizePoolLabel = useCallback((value: string) => {
    setPrizePoolState(normalizePrizePoolLabel(value));
  }, []);

  const refreshPrizePool = useCallback(async () => {
    try {
      const res = await fetch('/api/config/public', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        prizePoolLabel?: string;
      };
      if (data.ok && data.prizePoolLabel) {
        setPrizePoolState(normalizePrizePoolLabel(data.prizePoolLabel));
      }
    } catch {
      // Keep current default/cached prize pool label on transient failure
    }
  }, []);

  useEffect(() => {
    void refreshPrizePool();
  }, [refreshPrizePool]);

  return (
    <PrizePoolContext.Provider
      value={{ prizePoolLabel, setPrizePoolLabel, refreshPrizePool }}
    >
      {children}
    </PrizePoolContext.Provider>
  );
}

export function usePrizePool() {
  return useContext(PrizePoolContext);
}
