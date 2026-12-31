import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ApiFailure, assertSameOrigin, MAX_BODY_BYTES, privateCookie, readJson, route } from '@/lib/server/http';
import { clientAddress } from '@/lib/server/rateLimit';
import { foldSearch, searchPatterns } from '@/lib/server/search';
import { parseAddItem, parseCreateOrder, parseProductQuery, parseTracking } from '@/lib/server/validation';

const own = new URL('https://shop.example/');

function post(body: string, headers: Record<string, string> = {}): Request {
  return new Request(own, { method: 'POST', body, headers: { 'Content-Type': 'application/json', ...headers } });
}

/** The failure a call ends with. */
function failure(call: () => unknown): ApiFailure {
  try {
    call();
  } catch (error) {
    if (error instanceof ApiFailure) return error;
  }
  throw new Error('The call was not refused');
}

describe('the origin check', () => {
  it('lets only the shop itself through', () => {
    expect(() => assertSameOrigin(post('{}', { Origin: 'https://shop.example' }), own)).not.toThrow();
    for (const origin of ['https://evil.example', 'http://shop.example', 'https://shop.example.evil.example', 'null']) {
      expect(() => assertSameOrigin(post('{}', { Origin: origin }), own)).toThrow('forbidden_origin');
    }
    expect(() => assertSameOrigin(post('{}'), own)).toThrow('forbidden_origin');
  });
});

describe('request bodies', () => {
  it('are read as JSON objects only', async () => {
    await expect(readJson(post('{"a":1}'))).resolves.toEqual({ a: 1 });
    await expect(readJson(post('[1]'))).rejects.toThrow('invalid_input');
    await expect(readJson(post('{'))).rejects.toThrow('invalid_input');
    await expect(readJson(post('{}', { 'Content-Type': 'text/plain' }))).rejects.toThrow('invalid_input');
  });

  it('are refused over the limit, with or without a stated length', async () => {
    const large = JSON.stringify({ a: 'x'.repeat(MAX_BODY_BYTES) });
    await expect(readJson(post(large))).rejects.toMatchObject({ detail: { status: 413 } });
    await expect(readJson(post('{}', { 'Content-Length': '999999' }))).rejects.toMatchObject({ detail: { status: 413 } });
  });
});

describe('answers', () => {
  it('never say what went wrong inside', async () => {
    const response = await route(async () => {
      throw new TypeError('secret detail');
    })(new Request(own), undefined);
    expect(response.status).toBe(500);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ error: { code: 'server_error' } });
  });

  it('set cookies scripts cannot read, secure on https', () => {
    expect(privateCookie('a', 'b', 60, own)).toBe('a=b; Path=/; Max-Age=60; HttpOnly; SameSite=Lax; Secure');
    expect(privateCookie('a', 'b', 60, new URL('http://localhost:3000'))).not.toContain('Secure');
  });
});

describe('validation', () => {
  const order = {
    idempotencyKey: randomUUID(), expectedTotalKurus: 50990, lang: 'tr', email: ' Ada@Example.com ', fullName: 'Ada Örnek',
    phone: '+90 500 000 00 00', addressLine: 'Örnek Sok. No: 1', district: 'Kadıköy', city: 'İstanbul',
    postalCode: '34000', paymentMethod: 'bank_transfer',
  };

  it('keeps only the known fields of an order', () => {
    const parsed = parseCreateOrder({ ...order, status: 'paid', totalKurus: 1 });
    expect(parsed).toEqual({ ...order, email: 'ada@example.com', note: '' });
  });

  it('names every field with a problem', () => {
    const refused = failure(() =>
      parseCreateOrder({ ...order, email: 'ada', city: '', fullName: 'x'.repeat(121), paymentMethod: 'card', phone: 5 }),
    );
    expect(refused.detail.fields).toEqual({
      email: 'invalid', city: 'required', fullName: 'too_long', paymentMethod: 'invalid', phone: 'invalid',
    });
  });

  it('takes whole quantities from 1 to 20', () => {
    const variantId = randomUUID();
    expect(parseAddItem({ variantId, quantity: 20 })).toEqual({ variantId, quantity: 20 });
    for (const quantity of [0, -1, 21, 1.5, '2', null]) {
      expect(failure(() => parseAddItem({ variantId, quantity })).detail.fields).toHaveProperty('quantity');
    }
  });

  it('reads tracking details as people type them', () => {
    expect(parseTracking({ code: ' orn-abcd2345 ', email: 'ADA@example.com' })).toEqual({
      code: 'ORN-ABCD2345', email: 'ada@example.com',
    });
  });

  it('accepts only listed filters and sorts', () => {
    const parsed = parseProductQuery(new URLSearchParams('q=mug&category=kitchen&color=sand&minKurus=100&inStock=true&sort=price_asc&page=2'));
    expect(parsed).toMatchObject({
      q: 'mug', category: 'kitchen', color: 'sand', minKurus: 100, inStock: true, sort: 'price_asc', page: 2,
    });
    const refused = failure(() =>
      parseProductQuery(new URLSearchParams('category=x&minKurus=-1&sort=price;drop&page=0&collection=../a&color=Sand;')),
    );
    expect(Object.keys(refused.detail.fields ?? {}).sort()).toEqual([
      'category', 'collection', 'color', 'minKurus', 'page', 'sort',
    ]);
  });
});

describe('the visitor address', () => {
  const headers = new Headers({ 'X-Forwarded-For': '1.1.1.1, 203.0.113.7' });

  it('is read only as far as proxies are trusted', () => {
    expect(clientAddress(headers, 0)).toBeNull();
    expect(clientAddress(headers, 1)).toBe('203.0.113.7');
    expect(clientAddress(headers, 3)).toBeNull();
    expect(clientAddress(new Headers(), 1)).toBeNull();
  });

  it('counts one IPv6 network as one visitor', () => {
    const from = (address: string) => clientAddress(new Headers({ 'X-Forwarded-For': address }), 1);
    expect(from('2001:db8::1')).toBe(from('2001:0db8:0:0:ffff::2'));
    expect(from('2001:db8::1')).not.toBe(from('2001:db8:0:1::1'));
    expect(from('::ffff:203.0.113.7')).toBe('203.0.113.7');
  });
});

describe('search', () => {
  it('ignores capitals and Turkish letters and escapes wildcards', () => {
    expect(foldSearch('IŞIK Işık ışık')).toBe('isik isik isik');
    expect(searchPatterns(' Yün  100%_ ')).toEqual(['%yun%', '%100\\%\\_%']);
    expect(searchPatterns('  ')).toEqual([]);
  });
});
