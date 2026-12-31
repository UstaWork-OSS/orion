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

const rules = { shippingKurus: 8990, freeShippingFromKurus: 150000, vatPercent: 20 };
const now = new Date('2026-01-15T12:00:00Z');

function code(change: Partial<DiscountRules> = {}): DiscountRules {
  return {
    kind: 'percent', percent: 10, amountKurus: null, minSubtotalKurus: 0, startsAt: null, expiresAt: null,
    usageLimit: null, usedCount: 0, isActive: true, ...change,
  };
}

describe('totals', () => {
  it('adds shipping below the threshold and contains the VAT', () => {
    expect(calculateTotals(42000, 0, rules)).toEqual({
      subtotalKurus: 42000, discountKurus: 0, shippingKurus: 8990, totalKurus: 50990, vatIncludedKurus: 8498,
    });
  });

  it('ships free from exactly the threshold', () => {
    expect(calculateTotals(149999, 0, rules).shippingKurus).toBe(8990);
    expect(calculateTotals(150000, 0, rules).shippingKurus).toBe(0);
  });

  it('judges free shipping after the discount', () => {
    const totals = calculateTotals(160000, 16000, rules);
    expect(totals.shippingKurus).toBe(8990);
    expect(totals.totalKurus).toBe(152990);
    expect(untilFreeShipping(144000, rules)).toBe(6000);
    expect(untilFreeShipping(150000, rules)).toBe(0);
  });

  it('charges nothing for an empty cart', () => {
    expect(calculateTotals(0, 0, rules).totalKurus).toBe(0);
  });

  it('rounds the VAT to a whole kuruş', () => {
    expect(vatIncluded(12000, 20)).toBe(2000);
    expect(vatIncluded(100, 20)).toBe(17);
  });
});

describe('discounts', () => {
  it('take a share or an amount, never more than the goods cost', () => {
    expect(discountAmount(code(), 42005)).toBe(4201);
    const fixed = code({ kind: 'fixed', percent: null, amountKurus: 15000 });
    expect(discountAmount(fixed, 150000)).toBe(15000);
    expect(discountAmount(fixed, 9000)).toBe(9000);
  });

  it('say why they cannot be used', () => {
    expect(discountProblem(code(), 100, now)).toBeNull();
    expect(discountProblem(code({ isActive: false }), 100, now)).toBe('discount_invalid');
    expect(discountProblem(code({ startsAt: new Date('2026-02-01') }), 100, now)).toBe('discount_invalid');
    expect(discountProblem(code({ expiresAt: now }), 100, now)).toBe('discount_expired');
    expect(discountProblem(code({ usageLimit: 1, usedCount: 1 }), 100, now)).toBe('discount_used_up');
    expect(discountProblem(code({ minSubtotalKurus: 150000 }), 149999, now)).toBe('discount_minimum');
    expect(discountProblem(code({ minSubtotalKurus: 150000 }), 150000, now)).toBeNull();
  });
});

describe('stock status', () => {
  it('follows the units left', () => {
    expect([0, 1, 5, 6].map((units) => stockStatus(units, 5))).toEqual([
      'sold_out', 'low_stock', 'low_stock', 'in_stock',
    ]);
  });
});
