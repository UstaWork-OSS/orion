import type { Metadata } from 'next';
import { copy } from '@/lib/copy';
import { StoreTerms } from './_components/StoreTerms';

const { terms } = copy;

export const metadata: Metadata = { title: terms.title, description: terms.intro };

export default function DeliveryReturnsPage() {
  return (
    <main id="main" className="container page stack">
      <h1 className="section-title">{terms.title}</h1>
      <p className="lead">{terms.intro}</p>
      <StoreTerms />
    </main>
  );
}
