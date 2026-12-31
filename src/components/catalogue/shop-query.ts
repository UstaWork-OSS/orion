import type { CategorySlug, ColorOption, ProductQuery, ProductSort, Store } from '@/lib/contract';

export const CATEGORIES: CategorySlug[] = ['kitchen', 'textiles', 'lighting', 'decor'];
export const SORTS: ProductSort[] = ['featured', 'newest', 'price_asc', 'price_desc'];
export const MAX_SEARCH = 80;

/** What the shop's address asks for. Prices are whole lira. */
export type ShopFilters = {
  q: string;
  collection: string;
  /** Key of a colour, such as 'sand'. */
  color: string;
  min: number | null;
  max: number | null;
  inStock: boolean;
  sort: ProductSort;
  page: number;
};

export const NO_FILTERS: ShopFilters = {
  q: '',
  collection: '',
  color: '',
  min: null,
  max: null,
  inStock: false,
  sort: 'featured',
  page: 1,
};

export function isCategory(value: string): value is CategorySlug {
  return CATEGORIES.some((category) => category === value);
}

/** The colours the store's products come in; none until the store lists them. */
export function storeColors(store: Store | null): ColorOption[] {
  return store?.colors ?? [];
}

/** Whole lira from what a person typed ("1.250" and "1,250" too), else null. */
export function readPrice(text: string): number | null {
  const digits = text.trim().replace(/[.,\s](?=\d{3}(?!\d))/g, '');
  return /^\d{1,6}$/.test(digits) ? Number(digits) : null;
}

/** The filters in an address; whatever is not valid is left out. */
export function readFilters(params: Pick<URLSearchParams, 'get'>): ShopFilters {
  const min = readPrice(params.get('min') ?? '');
  const max = readPrice(params.get('max') ?? '');
  const collection = params.get('collection') ?? '';
  const color = params.get('color') ?? '';
  const page = params.get('page') ?? '';
  return {
    q: (params.get('q') ?? '').trim().slice(0, MAX_SEARCH),
    collection: /^[a-z0-9-]{1,80}$/.test(collection) ? collection : '',
    color: /^[a-z0-9-]{1,80}$/.test(color) ? color : '',
    min,
    max: min !== null && max !== null && max < min ? null : max,
    inStock: params.get('stock') === 'in',
    sort: SORTS.find((sort) => sort === params.get('sort')) ?? 'featured',
    page: /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1,
  };
}

/** The address of a category with these filters. */
export function shopHref(category: CategorySlug | null, filters: ShopFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.collection) params.set('collection', filters.collection);
  if (filters.color) params.set('color', filters.color);
  if (filters.min !== null) params.set('min', String(filters.min));
  if (filters.max !== null) params.set('max', String(filters.max));
  if (filters.inStock) params.set('stock', 'in');
  if (filters.sort !== 'featured') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  const search = params.toString();
  const path = category ? `/shop/${category}` : '/shop';
  return search ? `${path}?${search}` : path;
}

/** The same filters as the API takes them. */
export function toProductQuery(category: CategorySlug | null, filters: ShopFilters): ProductQuery {
  return {
    q: filters.q || undefined,
    category: category ?? undefined,
    collection: filters.collection || undefined,
    color: filters.color || undefined,
    minKurus: filters.min === null ? undefined : filters.min * 100,
    maxKurus: filters.max === null ? undefined : filters.max * 100,
    inStock: filters.inStock || undefined,
    sort: filters.sort,
    page: filters.page,
  };
}
