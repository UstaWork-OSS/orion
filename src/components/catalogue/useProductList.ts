'use client';

import { useEffect, useState } from 'react';
import type { ProductList, ProductQuery } from '@/lib/contract';
import { storefront } from '@/lib/storefront-client';

type Answer = { query: ProductQuery; list: ProductList | null };

/**
 * The products of a query. The last list stays while the next one loads.
 * The query must keep its identity between renders.
 */
export function useProductList(query: ProductQuery) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const settle = (list: ProductList | null) => {
      if (!request.signal.aborted) setAnswer({ query, list });
    };
    storefront.products(query, request.signal).then(settle, () => settle(null));
    return () => request.abort();
  }, [attempt, query]);

  const loading = answer?.query !== query;
  return {
    list: answer?.list ?? null,
    loading,
    failed: !loading && answer?.list === null,
    retry: () => {
      setAnswer(null);
      setAttempt((count) => count + 1);
    },
  };
}
