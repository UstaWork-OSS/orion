'use client';

import Link from 'next/link';
import { NO_FILTERS, shopHref, type ShopFilters } from '@/components/catalogue/shop-query';
import type { useProductList } from '@/components/catalogue/useProductList';
import { EmptyState } from '@/components/EmptyState';
import { useCopy } from '@/components/LangProvider';
import { PhotoNote } from '@/components/PhotoNote';
import { ProductCard } from '@/components/ProductCard';
import type { CategorySlug } from '@/lib/contract';
import { fill } from '@/lib/copy';

type Props = {
  category: CategorySlug | null;
  filters: ShopFilters;
  result: ReturnType<typeof useProductList>;
  onClear: () => void;
};

/** The found products with their pages, or why there are none. */
export function ShopResults({ category, filters, result, onClear }: Props) {
  const { error, shop } = useCopy();
  const { failed, list, loading, retry } = result;
  if (failed) {
    return (
      <div className="callout callout-negative spread" role="alert">
        <span>{shop.failed}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={retry}>{error.retry}</button>
      </div>
    );
  }
  if (!list) {
    return (
      <div className="grid-3 shop-results" aria-busy="true">
        {Array.from({ length: 6 }, (_, item) => <div key={item} className="skeleton photo" />)}
      </div>
    );
  }
  if (list.items.length === 0) {
    if (list.total > 0) {
      return <EmptyState title={shop.pastEnd} action={<Link className="btn btn-primary" href={shopHref(category, { ...filters, page: 1 })}>{shop.firstPage}</Link>} />;
    }
    const filtered = shopHref(null, { ...filters, sort: 'featured', page: 1 }) !== shopHref(null, NO_FILTERS);
    return (
      <EmptyState
        title={shop.emptyTitle}
        body={filtered ? shop.emptyBody : shop.emptyCategoryBody}
        action={
          filtered ? <button type="button" className="btn btn-primary" onClick={onClear}>{shop.clear}</button>
          : category ? <Link className="btn btn-primary" href="/shop">{shop.seeAll}</Link>
          : null
        }
      />
    );
  }
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));
  const step = (page: number, label: string) =>
    page >= 1 && page <= pages ? (
      <Link className="btn btn-secondary btn-sm" href={shopHref(category, { ...filters, page })}>{label}</Link>
    ) : (
      <button type="button" className="btn btn-secondary btn-sm" disabled>{label}</button>
    );
  return (
    <>
      <div className="grid-3 shop-results" aria-busy={loading}>
        {list.items.map((product) => <ProductCard key={product.slug} product={product} />)}
      </div>
      <PhotoNote images={list.items.map(({ image }) => image)} />
      {pages > 1 ? (
        <nav className="shop-pages" aria-label={shop.pages}>
          {step(list.page - 1, shop.previous)}
          <span className="num">{fill(shop.page, { page: list.page, pages })}</span>
          {step(list.page + 1, shop.next)}
        </nav>
      ) : null}
    </>
  );
}
