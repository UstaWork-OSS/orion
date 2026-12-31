import type { Metadata } from 'next';
import { copy } from '@/lib/copy';
import { TrackingScreen } from './_components/TrackingScreen';
import '@/components/order/order.css';

export const metadata: Metadata = { title: copy.tracking.title, description: copy.tracking.intro };

export default async function TrackingPage({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  return (
    <main id="main" className="container order-page">
      <TrackingScreen initialCode={typeof code === 'string' ? code.slice(0, 40) : ''} />
    </main>
  );
}
