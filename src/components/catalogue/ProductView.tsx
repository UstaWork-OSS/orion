'use client';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductBuy } from '@/components/catalogue/ProductBuy';
import { ProductGallery } from '@/components/catalogue/ProductGallery';
import { useLiveProduct } from '@/components/catalogue/useLiveProduct';
import { ErrorState } from '@/components/ErrorState';
import { useCopy, useLang } from '@/components/LangProvider';
import { PhotoNote } from '@/components/PhotoNote';
import { ProductCard } from '@/components/ProductCard';
import type { ProductDetail } from '@/lib/contract';
import { localize } from '@/lib/lang';
import './product.css';

/** One product with its live stock. Give it the slug as key. */
export function ProductView({ slug, initial }: { slug: string; initial: ProductDetail | null }) {
  const lang = useLang();
  const { categories, loading, nav, productPage: copy, shop } = useCopy();
  const { product, problem, refresh } = useLiveProduct(slug, initial);
  if (problem === 'missing') notFound();
  if (!product) {
    return (
      <main id="main" className="container product-page" aria-busy={problem === null}>
        {problem ? <ErrorState body={copy.failed} onRetry={() => void refresh()} /> : (
          <>
            <p className="visually-hidden" role="status">{loading}</p>
            <div className="product-layout">
              <div className="skeleton photo" />
              <div className="stack">
                <div className="skeleton" style={{ height: 44, width: '70%' }} />
                <div className="skeleton" style={{ height: 32, width: '30%' }} />
                <div className="skeleton" style={{ height: 160 }} />
              </div>
            </div>
          </>
        )}
      </main>
    );
  }
  const { category, related } = product;
  return (
    <main id="main" className="container product-page">
      <nav className="product-crumbs small" aria-label={shop.crumbs}>
        <Link href="/">{nav.home}</Link>
        <span aria-hidden="true">/</span>
        <Link href="/shop">{nav.shop}</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/shop/${category}`}>{category === 'kitchen' ? categories.kitchenLong : categories[category]}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{localize(product.title, lang)}</span>
      </nav>
      <div className="product-layout">
        <ProductGallery product={product} />
        <ProductBuy product={product} stale={problem === 'failed'} onRefresh={() => void refresh()} />
      </div>
      {related.length > 0 ? (
        <section className="stack" aria-labelledby="product-related-title">
          <h2 className="section-title" id="product-related-title">{copy.related}</h2>
          <div className="grid-4">
            {related.slice(0, 4).map((item) => <ProductCard key={item.slug} product={item} />)}
          </div>
          <PhotoNote images={related.map(({ image }) => image)} />
        </section>
      ) : null}
    </main>
  );
}
