import type { Metadata } from 'next';
import { copy } from '@/lib/copy';
import { CheckoutScreen } from './_components/CheckoutScreen';
import '@/components/order/order.css';

export const metadata: Metadata = { title: copy.checkout.title, robots: { index: false } };

export default function CheckoutPage() {
  return (
    <main id="main" className="container order-page">
      <CheckoutScreen />
    </main>
  );
}
