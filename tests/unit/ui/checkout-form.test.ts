import { describe, expect, it } from 'vitest';
import { checkDetails, newIdempotencyKey, readDetails } from '@/components/order/checkout-form';

const good = {
  email: 'ada@example.com',
  phone: '+90 532 000 00 00',
  fullName: 'Ada Yılmaz',
  addressLine: 'Moda Cad. 112/4',
  district: 'Kadıköy',
  city: 'İstanbul',
  postalCode: '34710',
};

describe('checkout details', () => {
  it('reads trimmed values and calls missing ones required', () => {
    const data = new FormData();
    data.set('email', ' ada@example.com ');
    const details = readDetails(data);
    expect(details.email).toBe('ada@example.com');
    expect(checkDetails(details)).toMatchObject({ phone: 'required', postalCode: 'required' });
  });

  it('accepts good details and names the wrong ones', () => {
    expect(checkDetails(good)).toEqual({});
    expect(checkDetails({ ...good, email: 'ada@', phone: '12', postalCode: '3471' })).toEqual({
      email: 'invalid',
      phone: 'invalid',
      postalCode: 'invalid',
    });
  });

  it('makes a new version 4 UUID each time', () => {
    const key = newIdempotencyKey();
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newIdempotencyKey()).not.toBe(key);
  });
});
