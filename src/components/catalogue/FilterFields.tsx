'use client';

import { PriceFilter } from '@/components/catalogue/PriceFilter';
import { storeColors, type ShopFilters } from '@/components/catalogue/shop-query';
import { useCopy, useLang } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';
import { localize } from '@/lib/lang';

type Props = { filters: ShopFilters; onChange: (change: Partial<ShopFilters>) => void };

/** Price, availability, colour and collection: beside the results or in a slide-over. */
export function FilterFields({ filters, onChange }: Props) {
  const lang = useLang();
  const { shop } = useCopy();
  const { store } = useStore();
  const collections = store?.collections ?? [];
  const colors = storeColors(store);
  return (
    <>
      <PriceFilter min={filters.min} max={filters.max} onChange={onChange} />
      <label className="spread shop-stock">
        <span>{shop.inStock}</span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={filters.inStock}
          onChange={(event) => onChange({ inStock: event.target.checked })}
        />
      </label>
      {colors.length > 0 ? (
        <div className="stack shop-group">
          <h3 className="shop-group-title">{shop.colour}</h3>
          <div className="cluster shop-chips" role="group" aria-label={shop.colour}>
            {colors.map(({ key, label, hex }) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={key === filters.color}
                onClick={() => onChange({ color: key === filters.color ? '' : key })}
              >
                <i className="shop-swatch" style={{ backgroundColor: hex }} />
                {localize(label, lang)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {collections.length > 0 ? (
        <div className="stack shop-group">
          <h3 className="shop-group-title">{shop.collection}</h3>
          <div className="cluster shop-chips" role="group" aria-label={shop.collection}>
            {collections.map(({ slug, title }) => (
              <button
                key={slug}
                type="button"
                className="chip"
                aria-pressed={slug === filters.collection}
                onClick={() => onChange({ collection: slug === filters.collection ? '' : slug })}
              >
                {localize(title, lang)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
