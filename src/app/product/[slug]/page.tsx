import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductView } from '@/components/catalogue/ProductView';
import { copy } from '@/lib/copy';
import { appUrl } from '@/lib/env';
import { productPhoto } from '@/lib/images';
import { readProduct } from '@/lib/server/read-product';

// Stock and prices are read for every request, never at build time.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await readProduct(slug);
  if (product === 'missing') notFound();
  if (!product) return { title: copy.nav.shop };
  const { title, description } = product;
  const path = `/product/${slug}`;
  const photo = productPhoto(product.image.slug, product.image.view);
  return {
    metadataBase: appUrl(),
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: photo ? [photo] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await readProduct(slug);
  if (product === 'missing') notFound();
  return <ProductView key={slug} slug={slug} initial={product} />;
}
