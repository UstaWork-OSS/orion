'use client';

import { useStore } from '@/components/StoreProvider';
import { StoreText } from '@/components/StoreText';
import { copy } from '@/lib/copy';

/** The store's delivery and return terms, folded under the product. */
export function ProductTerms() {
  const { error, footer, home, loading, productPage: words, terms } = copy;
  const { store, failed, retry } = useStore();
  const example = store?.isDemo ? <span className="example-tag">{footer.example}</span> : null;
  const waiting = failed ? (
    <p>
      {words.termsFailed}{' '}
      <button type="button" className="link-button" onClick={retry}>{error.retry}</button>
    </p>
  ) : <p>{loading}</p>;
  return (
    <div className="product-terms">
      <details>
        <summary>{terms.delivery}</summary>
        <div>
          <p><StoreText text={home.shipBody} fallback={home.shipFallback} /></p>
          {store ? <p className="prose">{store.deliveryTerms} {example}</p> : waiting}
        </div>
      </details>
      <details>
        <summary>{terms.returns}</summary>
        <div>{store ? <p className="prose">{store.returnTerms} {example}</p> : waiting}</div>
      </details>
    </div>
  );
}
