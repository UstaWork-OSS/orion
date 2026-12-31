'use client';

import Link from 'next/link';
import { useLang } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';
import { localize } from '@/lib/lang';

/** The store's collections, under the rooms. */
export function CollectionLinks() {
  const lang = useLang();
  const { store } = useStore();
  return (
    <div className="cluster collection-links">
      {store?.collections.map(({ slug, title }) => (
        <Link key={slug} className="chip" href={`/shop?collection=${encodeURIComponent(slug)}`}>{localize(title, lang)}</Link>
      ))}
    </div>
  );
}
