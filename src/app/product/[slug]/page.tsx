import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductView } from '@/components/catalogue/ProductView';
import { copyFor } from '@/lib/copy';
import { appUrl } from '@/lib/env';
import { productPhoto } from '@/lib/images';
import { localize } from '@/lib/lang';
import { getLang } from '@/lib/request-lang';
import { readProduct } from '@/lib/server/read-product';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const product = await readProduct(slug);
  if (product === 'missing') notFound();
  if (!product) return { title: copyFor(lang).nav.shop };
  const title = localize(product.title, lang);
  const description = localize(product.description, lang);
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
  // The cookies are read first, so the page is never rendered ahead of time.
  await getLang();
  const { slug } = await params;
  const product = await readProduct(slug);
  if (product === 'missing') notFound();
  return <ProductView key={slug} slug={slug} initial={product} />;
}
