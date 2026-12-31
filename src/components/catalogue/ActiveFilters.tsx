'use client';

import type { ShopFilters } from '@/components/catalogue/shop-query';
import { Icon } from '@/components/Icon';
import { useCopy, useLang } from '@/components/LangProvider';
import { fill } from '@/lib/copy';
import { formatMoney } from '@/lib/money';

type Props = {
  filters: ShopFilters;
  collectionTitle: string;
  colorTitle: string;
  onChange: (change: Partial<ShopFilters>) => void;
  onClear: () => void;
};

/** The filters in use, each with a way to take it off. */
export function ActiveFilters({ filters, collectionTitle, colorTitle, onChange, onClear }: Props) {
  const lang = useLang();
  const { shop } = useCopy();
  const { q, collection, color, min, max, inStock } = filters;
  const price = min !== null && max !== null ? shop.priceBetween : min !== null ? shop.priceFrom : shop.priceUpTo;
  const active: { name: string; off: Partial<ShopFilters> }[] = [];
  if (q) active.push({ name: `“${q}”`, off: { q: '' } });
  if (collection) active.push({ name: collectionTitle, off: { collection: '' } });
  if (color) active.push({ name: colorTitle, off: { color: '' } });
  if (min !== null || max !== null) {
    const values = { min: formatMoney((min ?? 0) * 100, lang), max: formatMoney((max ?? 0) * 100, lang) };
    active.push({ name: fill(price, values), off: { min: null, max: null } });
  }
  if (inStock) active.push({ name: shop.inStock, off: { inStock: false } });
  if (active.length === 0) return null;
  return (
    <div className="cluster shop-chips">
      {active.map(({ name, off }) => (
        <button key={name} type="button" className="chip shop-active" aria-label={fill(shop.removeFilter, { name })} onClick={() => onChange(off)}>
          <span>{name}</span>
          <Icon name="close" size={14} />
        </button>
      ))}
      <button type="button" className="link-button" onClick={onClear}>{shop.clear}</button>
    </div>
  );
}
