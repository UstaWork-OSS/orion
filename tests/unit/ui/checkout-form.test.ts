import { describe, expect, it } from 'vitest';
import { checkDetails, newIdempotencyKey, readDetails } from '@/components/order/checkout-form';

const good = {
  email: 'ada@example.com',
  phone: '+1 202 555 0147',
  fullName: 'Ada Palmer',
  addressLine: '12 Market Street, Apt 4',
  city: 'Springfield',
  region: 'Sample State',
  postalCode: '10001',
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
    expect(checkDetails({ ...good, email: 'ada@', phone: '12', postalCode: '1' })).toEqual({
      email: 'invalid',
      phone: 'invalid',
      postalCode: 'invalid',
    });
  });

  it('takes postal codes and phone numbers from any country', () => {
    const wrongWith = (change: Partial<typeof good>) => Object.keys(checkDetails({ ...good, ...change }));
    for (const postalCode of ['101', '10001-1234', 'SW1A 1AA', 'k1a 0b1', '1234567890']) expect(wrongWith({ postalCode })).toEqual([]);
    for (const postalCode of ['12', '-1234', '1234-', '12345678901', '12_34']) expect(wrongWith({ postalCode })).toEqual(['postalCode']);
    for (const phone of ['5550147', '(202) 555-0147', '+123456789012345']) expect(wrongWith({ phone })).toEqual([]);
    for (const phone of ['555014', '1234567890123456', 'call me 5550147']) expect(wrongWith({ phone })).toEqual(['phone']);
  });

  it('makes a new version 4 UUID each time', () => {
    const key = newIdempotencyKey();
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newIdempotencyKey()).not.toBe(key);
  });
});
