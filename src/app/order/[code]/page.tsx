import type { Metadata } from 'next';
import { copy } from '@/lib/copy';
import { ConfirmationScreen } from './_components/ConfirmationScreen';
import '@/components/order/order.css';

export const metadata: Metadata = { title: copy.confirmation.title, robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <main id="main" className="container order-page order-narrow">
      <ConfirmationScreen key={code} code={code} />
    </main>
  );
}
