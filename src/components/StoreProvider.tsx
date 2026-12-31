'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Store } from '@/lib/contract';
import { storefront } from '@/lib/storefront-client';

type StoreValue = {
  /** Null until the store's details have arrived. */
  store: Store | null;
  failed: boolean;
  retry: () => void;
};

const StoreContext = createContext<StoreValue>({ store: null, failed: false, retry: () => {} });

/** The store's details: contacts, terms, shipping, categories and collections. */
export function useStore(): StoreValue {
  return useContext(StoreContext);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    storefront.store(request.signal).then(
      (answer) => setStore(answer),
      () => {
        if (!request.signal.aborted) setFailed(true);
      },
    );
    return () => request.abort();
  }, [attempt]);

  const value = useMemo<StoreValue>(
    () => ({
      store,
      failed,
      retry: () => {
        setFailed(false);
        setAttempt((count) => count + 1);
      },
    }),
    [failed, store],
  );
  return <StoreContext value={value}>{children}</StoreContext>;
}
