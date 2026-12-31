import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { shopMetadata } from '@/components/catalogue/shop-metadata';
import { isCategory } from '@/components/catalogue/shop-query';
import { ShopView } from '@/components/catalogue/ShopView';

// The address filters and APP_URL are only known when a request comes in.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  return shopMetadata(category);
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  return <ShopView category={category} />;
}
