'use client';

import Link from 'next/link';
import { useStore } from '@/components/StoreProvider';

/** The store's collections, under the rooms. */
export function CollectionLinks() {
  const { store } = useStore();
  return (
    <div className="cluster collection-links">
      {store?.collections.map(({ slug, title }) => (
        <Link key={slug} className="chip" href={`/shop?collection=${encodeURIComponent(slug)}`}>{title}</Link>
      ))}
    </div>
  );
}
