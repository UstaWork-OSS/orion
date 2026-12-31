import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiFailure, productsPath, storefront, toFailure } from '@/lib/storefront-client';

function answerWith(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('storefront client', () => {
  it('asks only for the filters that are set', () => {
    expect(productsPath({})).toBe('/api/products');
    expect(productsPath({ q: 'a&b', category: undefined, inStock: false, minCents: 0, page: 2 })).toBe(
      '/api/products?q=a%26b&minCents=0&page=2',
    );
  });

  it('sends a quantity to the variant and gives back the cart', async () => {
    const fetchMock = answerWith(200, { itemCount: 3 });
    await expect(storefront.setQuantity('a/b', { quantity: 3 })).resolves.toEqual({ itemCount: 3 });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cart/items/a%2Fb',
      expect.objectContaining({ method: 'PATCH', body: '{"quantity":3}' }),
    );
  });

  it('carries the code, the fields and the cart of an error', async () => {
    answerWith(409, { error: { code: 'out_of_stock', fields: { quantity: 'invalid' }, cart: { itemCount: 1 } } });
    const failure = await storefront.addItem({ variantId: 'v', quantity: 9 }).catch(toFailure);
    expect(failure).toBeInstanceOf(ApiFailure);
    expect(failure).toMatchObject({ code: 'out_of_stock', fields: { quantity: 'invalid' }, cart: { itemCount: 1 } });
  });

  it('calls a lost connection and an unreadable answer a server error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));
    await expect(storefront.cart()).rejects.toMatchObject({ code: 'server_error' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>', { status: 502 })));
    await expect(storefront.cart()).rejects.toMatchObject({ code: 'server_error' });
  });
});
