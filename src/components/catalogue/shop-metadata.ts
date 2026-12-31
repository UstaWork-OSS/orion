import type { Metadata } from 'next';
import type { CategorySlug } from '@/lib/contract';
import { copy } from '@/lib/copy';
import { appUrl } from '@/lib/env';

/** Title, description and address of a shop page. Filters share one address. */
export function shopMetadata(category: CategorySlug | null): Metadata {
  const { categories, nav, photo, shop } = copy;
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
