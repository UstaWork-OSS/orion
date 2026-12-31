'use client';

import { useCopy, useLang } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';
import { StoreText } from '@/components/StoreText';
import { localize } from '@/lib/lang';

/** The store's delivery and return terms, folded under the product. */
export function ProductTerms() {
  const lang = useLang();
  const { error, footer, home, loading, productPage: copy, terms } = useCopy();
  const { store, failed, retry } = useStore();
  const example = store?.isDemo ? <span className="example-tag">{footer.example}</span> : null;
  const waiting = failed ? (
    <p>
      {copy.termsFailed}{' '}
      <button type="button" className="link-button" onClick={retry}>{error.retry}</button>
    </p>
  ) : <p>{loading}</p>;
  return (
    <div className="product-terms">
      <details>
        <summary>{terms.delivery}</summary>
        <div>
          <p><StoreText text={home.shipBody} fallback={home.shipFallback} /></p>
          {store ? <p className="prose">{localize(store.deliveryTerms, lang)} {example}</p> : waiting}
        </div>
      </details>
      <details>
        <summary>{terms.returns}</summary>
        <div>{store ? <p className="prose">{localize(store.returnTerms, lang)} {example}</p> : waiting}</div>
      </details>
    </div>
  );
}
