'use client';

import { PriceFilter } from '@/components/catalogue/PriceFilter';
import { storeColors, type ShopFilters } from '@/components/catalogue/shop-query';
import { useStore } from '@/components/StoreProvider';
import { copy } from '@/lib/copy';

type Props = { filters: ShopFilters; onChange: (change: Partial<ShopFilters>) => void };

/** Price, availability, colour and collection: beside the results or in a slide-over. */
export function FilterFields({ filters, onChange }: Props) {
  const { shop } = copy;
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
                {label}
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
                {title}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
