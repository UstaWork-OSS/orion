import { describe, expect, it } from 'vitest';
import {
  calculateTotals,
  discountAmount,
  discountProblem,
  stockStatus,
  untilFreeShipping,
  vatIncluded,
  type DiscountRules,
} from '@/lib/server/pricing';

const rules = { shippingCents: 899, freeShippingFromCents: 15000, vatPercent: 20 };
const now = new Date('2026-01-15T12:00:00Z');

function code(change: Partial<DiscountRules> = {}): DiscountRules {
  return {
    kind: 'percent', percent: 10, amountCents: null, minSubtotalCents: 0, startsAt: null, expiresAt: null,
    usageLimit: null, usedCount: 0, isActive: true, ...change,
  };
}

describe('totals', () => {
  it('adds shipping below the threshold and contains the VAT', () => {
    expect(calculateTotals(4200, 0, rules)).toEqual({
      subtotalCents: 4200, discountCents: 0, shippingCents: 899, totalCents: 5099, vatIncludedCents: 850,
    });
  });

  it('ships free from exactly the threshold', () => {
    expect(calculateTotals(14999, 0, rules).shippingCents).toBe(899);
    expect(calculateTotals(15000, 0, rules).shippingCents).toBe(0);
  });

  it('judges free shipping after the discount', () => {
    const totals = calculateTotals(16000, 1600, rules);
    expect(totals.shippingCents).toBe(899);
    expect(totals.totalCents).toBe(15299);
    expect(untilFreeShipping(14400, rules)).toBe(600);
    expect(untilFreeShipping(15000, rules)).toBe(0);
  });

  it('charges nothing for an empty cart', () => {
    expect(calculateTotals(0, 0, rules).totalCents).toBe(0);
  });

  it('rounds the VAT to a whole cent', () => {
    expect(vatIncluded(12000, 20)).toBe(2000);
    expect(vatIncluded(100, 20)).toBe(17);
  });
});

describe('discounts', () => {
  it('take a share or an amount, never more than the goods cost', () => {
    expect(discountAmount(code(), 4205)).toBe(421);
    const fixed = code({ kind: 'fixed', percent: null, amountCents: 1500 });
    expect(discountAmount(fixed, 15000)).toBe(1500);
    expect(discountAmount(fixed, 900)).toBe(900);
  });

  it('say why they cannot be used', () => {
    expect(discountProblem(code(), 100, now)).toBeNull();
    expect(discountProblem(code({ isActive: false }), 100, now)).toBe('discount_invalid');
    expect(discountProblem(code({ startsAt: new Date('2026-02-01') }), 100, now)).toBe('discount_invalid');
    expect(discountProblem(code({ expiresAt: now }), 100, now)).toBe('discount_expired');
    expect(discountProblem(code({ usageLimit: 1, usedCount: 1 }), 100, now)).toBe('discount_used_up');
    expect(discountProblem(code({ minSubtotalCents: 15000 }), 14999, now)).toBe('discount_minimum');
    expect(discountProblem(code({ minSubtotalCents: 15000 }), 15000, now)).toBeNull();
  });
});

describe('stock status', () => {
  it('follows the units left', () => {
    expect([0, 1, 5, 6].map((units) => stockStatus(units, 5))).toEqual([
      'sold_out', 'low_stock', 'low_stock', 'in_stock',
    ]);
  });
});
