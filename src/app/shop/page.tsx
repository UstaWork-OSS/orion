import type { Metadata } from 'next';
import { shopMetadata } from '@/components/catalogue/shop-metadata';
import { ShopView } from '@/components/catalogue/ShopView';
import { getLang } from '@/lib/request-lang';

export async function generateMetadata(): Promise<Metadata> {
  return shopMetadata(null, await getLang());
}

export default function ShopPage() {
  return <ShopView category={null} />;
}
