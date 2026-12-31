import type { Metadata } from 'next';
import { copyFor } from '@/lib/copy';
import { getLang } from '@/lib/request-lang';
import { ConfirmationScreen } from './_components/ConfirmationScreen';
import '@/components/order/order.css';

export async function generateMetadata(): Promise<Metadata> {
  const { confirmation } = copyFor(await getLang());
  return { title: confirmation.title, robots: { index: false } };
}

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <main id="main" className="container order-page order-narrow">
      <ConfirmationScreen key={code} code={code} />
    </main>
  );
}
