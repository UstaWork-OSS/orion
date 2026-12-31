import type { Metadata } from 'next';
import type { CategorySlug, Lang } from '@/lib/contract';
import { copyFor } from '@/lib/copy';
import { appUrl } from '@/lib/env';

/** Title, description and address of a shop page. Filters share one address. */
export function shopMetadata(category: CategorySlug | null, lang: Lang): Metadata {
  const { categories, nav, photo, shop } = copyFor(lang);
  const title = category === 'kitchen' ? categories.kitchenLong : category ? categories[category] : nav.shop;
  const description = category ? `${photo[category]}. ${shop.intro}` : shop.intro;
  const path = category ? `/shop/${category}` : '/shop';
  return {
    metadataBase: appUrl(),
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path },
  };
}
