import type { Metadata } from 'next';
import { copyFor } from '@/lib/copy';
import { getLang } from '@/lib/request-lang';
import { CheckoutScreen } from './_components/CheckoutScreen';
import '@/components/order/order.css';

export async function generateMetadata(): Promise<Metadata> {
  const { checkout } = copyFor(await getLang());
  return { title: checkout.title, robots: { index: false } };
}

export default function CheckoutPage() {
  return (
    <main id="main" className="container order-page">
      <CheckoutScreen />
    </main>
  );
}
