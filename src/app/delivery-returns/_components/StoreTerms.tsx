'use client';

import { useCopy, useLang } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';
import { StoreText } from '@/components/StoreText';
import { localize } from '@/lib/lang';

/** The delivery and return terms the store has set. */
export function StoreTerms() {
  const lang = useLang();
  const { error, footer, home, loading, terms } = useCopy();
  const { store, failed, retry } = useStore();
  if (!store && failed) {
    return (
      <div className="callout callout-negative spread" role="alert">
        <span>{terms.failed}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={retry}>{error.retry}</button>
      </div>
    );
  }
  if (!store) {
    return (
      <div className="grid-2" aria-busy="true">
        <p className="visually-hidden" role="status">{loading}</p>
        <div className="skeleton" style={{ height: 180 }} />
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    );
  }
  const example = store.isDemo ? <span className="example-tag">{footer.example}</span> : null;
  return (
    <div className="grid-2">
      <section className="feature">
        <h2>{terms.delivery} {example}</h2>
        <p className="prose">{localize(store.deliveryTerms, lang)}</p>
        <p><StoreText text={home.shipBody} /></p>
      </section>
      <section className="feature">
        <h2>{terms.returns} {example}</h2>
        <p className="prose">{localize(store.returnTerms, lang)}</p>
      </section>
    </div>
  );
}
