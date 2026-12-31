'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProductDetail } from '@/lib/contract';
import { storefront, toFailure } from '@/lib/storefront-client';

const REFRESH_MS = 20_000;

/** A product whose stock and prices are read again every 20 seconds and on focus. */
export function useLiveProduct(slug: string, initial: ProductDetail | null) {
  const [product, setProduct] = useState(initial);
  const [problem, setProblem] = useState<'missing' | 'failed' | null>(null);
  const latest = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    latest.current?.abort();
    const request = new AbortController();
    latest.current = request;
    try {
      const answer = await storefront.product(slug, request.signal);
      if (request.signal.aborted) return;
      setProduct(answer);
      setProblem(null);
    } catch (error) {
      if (!request.signal.aborted) setProblem(toFailure(error).code === 'not_found' ? 'missing' : 'failed');
    }
  }, [slug]);

  useEffect(() => {
    const whenSeen = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const first = window.setTimeout(refresh);
    const timer = window.setInterval(whenSeen, REFRESH_MS);
    window.addEventListener('focus', whenSeen);
    document.addEventListener('visibilitychange', whenSeen);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      window.removeEventListener('focus', whenSeen);
      document.removeEventListener('visibilitychange', whenSeen);
      latest.current?.abort();
    };
  }, [refresh]);

  return { product, problem, refresh };
}
