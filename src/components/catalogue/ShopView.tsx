'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActiveFilters } from '@/components/catalogue/ActiveFilters';
import { FilterDrawer } from '@/components/catalogue/FilterDrawer';
import { FilterFields } from '@/components/catalogue/FilterFields';
import { CATEGORIES, MAX_SEARCH, NO_FILTERS, readFilters, shopHref, SORTS, storeColors, toProductQuery, type ShopFilters } from '@/components/catalogue/shop-query';
import { ShopResults } from '@/components/catalogue/ShopResults';
import { useProductList } from '@/components/catalogue/useProductList';
import { Icon } from '@/components/Icon';
import { useCopy, useLang } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';
import type { CategorySlug } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { localize } from '@/lib/lang';
import './shop.css';

/** The catalogue, all of it or one category. Its address holds every choice. */
export function ShopView({ category }: { category: CategorySlug | null }) {
  const lang = useLang();
  const { categories, header, loading: loadingText, nav, shop } = useCopy();
  const { store } = useStore();
  const params = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const query = useMemo(() => toProductQuery(category, filters), [category, filters]);
  const result = useProductList(query);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const count = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (search.current) search.current.value = filters.q;
  }, [filters.q]);

  // Next.js follows the history, so the choices show at once and Back works.
  function change(next: Partial<ShopFilters>) {
    window.history.pushState(null, '', shopHref(category, { ...filters, page: 1, ...next }));
  }
  // A removed filter takes its button along, so the focus moves to the count.
  function takeOff(next: Partial<ShopFilters>) {
    change(next);
    count.current?.focus();
  }
  const clear = () => takeOff({ ...NO_FILTERS, sort: filters.sort });

  const collection = store?.collections.find(({ slug }) => slug === filters.collection);
  const collectionTitle = collection ? localize(collection.title, lang) : filters.collection;
  const color = storeColors(store).find(({ key }) => key === filters.color);
  const place = category === 'kitchen' ? categories.kitchenLong : category ? categories[category] : nav.shop;
  const title = filters.q ? fill(shop.results, { q: filters.q }) : category ? place : (collection ? collectionTitle : place);
  const total = result.list?.total ?? null;
  return (
    <main id="main" className="container shop-page">
      <nav className="crumbs small" aria-label={shop.crumbs}>
        <Link href="/">{nav.home}</Link>
        <span aria-hidden="true">/</span>
        {category ? (
          <>
            <Link href="/shop">{nav.shop}</Link>
            <span aria-hidden="true">/</span>
          </>
        ) : null}
        <span aria-current="page">{place}</span>
      </nav>
      <header className="shop-header">
        <div>
          <h1>{title}</h1>
          <p className="muted">{collection ? localize(collection.description, lang) : shop.intro}</p>
        </div>
        <form
          className="shop-search"
          role="search"
          aria-label={shop.search}
          onSubmit={(event) => {
            event.preventDefault();
            change({ q: (search.current?.value ?? '').trim() });
          }}
        >
          <label className="search">
            <Icon name="search" />
            <input ref={search} className="input" type="search" name="q" maxLength={MAX_SEARCH} defaultValue={filters.q} placeholder={header.searchHint} aria-label={shop.search} />
          </label>
        </form>
      </header>
      <nav className="cluster shop-chips" aria-label={shop.categories}>
        {[null, ...CATEGORIES].map((item) => (
          <Link key={item ?? 'all'} className="chip" href={shopHref(item, { ...filters, page: 1 })} aria-current={item === category ? 'page' : undefined}>
            {item ? categories[item] : nav.all}
          </Link>
        ))}
      </nav>
      <div className="shop-layout">
        <aside className="shop-filters" aria-labelledby="shop-filters-title">
          <h2 id="shop-filters-title">{shop.filters}</h2>
          <FilterFields filters={filters} onChange={change} />
        </aside>
        <section className="stack" aria-labelledby="shop-results-title">
          <h2 className="visually-hidden" id="shop-results-title">{shop.products}</h2>
          <div className="shop-toolbar">
            <p className="shop-count" ref={count} tabIndex={-1} role="status">
              {total === null ? (result.loading ? loadingText : '') : total === 1 ? shop.one : fill(shop.many, { count: total })}
            </p>
            <button type="button" className="btn btn-secondary btn-sm shop-open" aria-haspopup="dialog" onClick={() => setDrawerOpen(true)}>
              {shop.filters}
            </button>
            <select className="input shop-sort" aria-label={shop.sort} value={filters.sort} onChange={(event) => change({ sort: SORTS.find((sort) => sort === event.target.value) })}>
              {SORTS.map((sort) => <option key={sort} value={sort}>{shop.sorts[sort]}</option>)}
            </select>
          </div>
          <ActiveFilters filters={filters} collectionTitle={collectionTitle} colorTitle={color ? localize(color.label, lang) : filters.color} onChange={takeOff} onClear={clear} />
          <ShopResults category={category} filters={filters} result={result} onClear={clear} />
        </section>
      </div>
      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        done={total === null ? shop.products : total === 1 ? shop.showOne : fill(shop.showMany, { count: total })}
      >
        <FilterFields filters={filters} onChange={change} />
      </FilterDrawer>
    </main>
  );
}
