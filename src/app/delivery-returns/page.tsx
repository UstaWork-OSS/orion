import type { Metadata } from 'next';
import { copyFor } from '@/lib/copy';
import { getLang } from '@/lib/request-lang';
import { StoreTerms } from './_components/StoreTerms';

export async function generateMetadata(): Promise<Metadata> {
  const { terms } = copyFor(await getLang());
  return { title: terms.title, description: terms.intro };
}

export default async function DeliveryReturnsPage() {
  const { terms } = copyFor(await getLang());
  return (
    <main id="main" className="container page stack">
      <h1 className="section-title">{terms.title}</h1>
      <p className="lead">{terms.intro}</p>
      <StoreTerms />
    </main>
  );
}
