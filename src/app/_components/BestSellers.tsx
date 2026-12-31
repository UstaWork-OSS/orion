'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { useCopy } from '@/components/LangProvider';
import { PhotoNote } from '@/components/PhotoNote';
import { ProductCard } from '@/components/ProductCard';
import type { CategorySlug, ProductCard as Product } from '@/lib/contract';
import { storefront } from '@/lib/storefront-client';

const SHOWN = 4;
const FILTERS: (CategorySlug | null)[] = [null, 'kitchen', 'textiles', 'lighting', 'decor'];

/** The featured products, of every category or of one. */
export function BestSellers() {
  const { bag, categories, error, home, loading, nav } = useCopy();
  const [category, setCategory] = useState<CategorySlug | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    storefront.products({ sort: 'featured', category: category ?? undefined }, request.signal).then(
      (list) => {
        if (!request.signal.aborted) setProducts(list.items.slice(0, SHOWN));
      },
      () => {
        if (!request.signal.aborted) setFailed(true);
      },
    );
    return () => request.abort();
  }, [attempt, category]);

  function load(next: CategorySlug | null) {
    if (next === category && !failed) return;
    setProducts(null);
    setFailed(false);
    setCategory(next);
    setAttempt((count) => count + 1);
  }

  return (
    <>
      <div className="home-head">
        <div className="section-head">
          <p className="eyebrow">{home.best}</p>
          <h2 className="section-title" id="home-best-h">{home.loved}</h2>
        </div>
        <div className="cluster" role="group" aria-label={home.filterBest}>
          {FILTERS.map((item) => (
            <button key={item ?? 'all'} type="button" className="chip" aria-pressed={item === category} onClick={() => load(item)}>
              {item ? categories[item] : nav.all}
            </button>
          ))}
        </div>
      </div>
      {failed ? (
        <div className="callout callout-negative spread" role="alert">
          <span>{home.bestFailed}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => load(category)}>{error.retry}</button>
        </div>
      ) : null}
      {!failed && products === null ? (
        <div className="grid-4" aria-busy="true">
          <p className="visually-hidden" role="status">{loading}</p>
          {Array.from({ length: SHOWN }, (_, item) => <div key={item} className="skeleton photo" />)}
        </div>
      ) : null}
      {products?.length === 0 ? (
        <EmptyState
          title={home.emptyTitle}
          body={home.emptyBody}
          action={<Link className="btn btn-secondary" href="/shop">{bag.browse}</Link>}
        />
      ) : null}
      {products && products.length > 0 ? (
        <>
          <div className="grid-4">
            {products.map((product) => <ProductCard key={product.slug} product={product} />)}
          </div>
          <PhotoNote className="home-note" images={products.map(({ image }) => image)} />
        </>
      ) : null}
    </>
  );
}
