import type { Metadata } from 'next';
import { copyFor } from '@/lib/copy';
import { getLang } from '@/lib/request-lang';
import { TrackingScreen } from './_components/TrackingScreen';
import '@/components/order/order.css';

export async function generateMetadata(): Promise<Metadata> {
  const { tracking } = copyFor(await getLang());
  return { title: tracking.title, description: tracking.intro };
}

export default async function TrackingPage({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  return (
    <main id="main" className="container order-page">
      <TrackingScreen initialCode={typeof code === 'string' ? code.slice(0, 40) : ''} />
    </main>
  );
}
