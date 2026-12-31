import type { Metadata } from 'next';
import { shopMetadata } from '@/components/catalogue/shop-metadata';
import { ShopView } from '@/components/catalogue/ShopView';

// The address filters and APP_URL are only known when a request comes in.
export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return shopMetadata(null);
}

export default function ShopPage() {
  return <ShopView category={null} />;
}
