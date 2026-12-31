import { describe, expect, it } from 'vitest';
import { NO_FILTERS, readFilters, readPrice, shopHref, toProductQuery } from '@/components/catalogue/shop-query';

const read = (search: string) => readFilters(new URLSearchParams(search));

describe('shop filters', () => {
  it('survive the way into the address and back', () => {
    const filters = { q: 'mug & bowl', collection: 'winter-table', color: 'sand', min: 100, max: 2500, inStock: true, sort: 'price_asc', page: 3 } as const;
    const href = shopHref('kitchen', filters);
    expect(href.startsWith('/shop/kitchen?')).toBe(true);
    expect(read(href.split('?')[1])).toEqual(filters);
    expect(shopHref(null, NO_FILTERS)).toBe('/shop');
  });

  it('leave out what is not valid', () => {
    expect(read('min=-5&max=abc&sort=evil&page=0&stock=yes&collection=../x&color=../x')).toEqual(NO_FILTERS);
    expect(read('min=500&max=100')).toMatchObject({ min: 500, max: null });
    expect(read(`q=${'a'.repeat(200)}`).q).toHaveLength(80);
  });

  it('reach the API in cents', () => {
    expect(toProductQuery('decor', { ...NO_FILTERS, color: 'sand', min: 0, max: 250 })).toMatchObject({ category: 'decor', color: 'sand', minCents: 0, maxCents: 25000 });
  });
});

describe('readPrice', () => {
  it('takes whole dollars with or without a thousands separator', () => {
    expect(['500', ' 1250 ', '1,250'].map(readPrice)).toEqual([500, 1250, 1250]);
    expect(['', '12,50', '1.250', '12.50', '-1', '1e3', '9999999'].map(readPrice)).toEqual(Array(7).fill(null));
  });
});
