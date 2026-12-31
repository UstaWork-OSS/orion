import type { ApiErrorCode, StockStatus, Totals } from '@/lib/contract';

// The shop's arithmetic, on integer kuruş only. Nothing here reads the
// database, so carts and orders share exactly the same rules.

export type ShippingRules = {
  shippingKurus: number;
  freeShippingFromKurus: number;
  vatPercent: number;
};

export type DiscountRules = {
  kind: 'percent' | 'fixed';
  percent: number | null;
  amountKurus: number | null;
  minSubtotalKurus: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

export type DiscountProblem = Extract<
  ApiErrorCode,
  'discount_invalid' | 'discount_expired' | 'discount_used_up' | 'discount_minimum'
>;

/** Why a code cannot be used on this subtotal now, or null when it can. */
export function discountProblem(rules: DiscountRules, subtotalKurus: number, now: Date): DiscountProblem | null {
  if (!rules.isActive || (rules.startsAt && rules.startsAt > now)) return 'discount_invalid';
  if (rules.expiresAt && rules.expiresAt <= now) return 'discount_expired';
  if (rules.usageLimit !== null && rules.usedCount >= rules.usageLimit) return 'discount_used_up';
  if (subtotalKurus <= 0 || subtotalKurus < rules.minSubtotalKurus) return 'discount_minimum';
  return null;
}

/** What a code takes off: never more than the goods cost. */
export function discountAmount(rules: DiscountRules, subtotalKurus: number): number {
  const amount =
    rules.kind === 'percent' ? Math.round((subtotalKurus * (rules.percent ?? 0)) / 100) : (rules.amountKurus ?? 0);
  return Math.min(Math.max(amount, 0), subtotalKurus);
}

/** The VAT already inside a price that includes it. */
export function vatIncluded(totalKurus: number, vatPercent: number): number {
  return Math.round((totalKurus * vatPercent) / (100 + vatPercent));
}

/** Free shipping is judged on what the goods cost after the discount. */
export function calculateTotals(subtotalKurus: number, discountKurus: number, rules: ShippingRules): Totals {
  const goods = subtotalKurus - discountKurus;
  const free = subtotalKurus === 0 || goods >= rules.freeShippingFromKurus;
  const shippingKurus = free ? 0 : rules.shippingKurus;
  const totalKurus = goods + shippingKurus;
  return {
    subtotalKurus,
    discountKurus,
    shippingKurus,
    totalKurus,
    vatIncludedKurus: vatIncluded(totalKurus, rules.vatPercent),
  };
}

/** How much more to buy for free shipping; 0 once it is free. */
export function untilFreeShipping(goodsKurus: number, rules: ShippingRules): number {
  if (rules.shippingKurus === 0) return 0;
  return Math.max(0, rules.freeShippingFromKurus - goodsKurus);
}

export function stockStatus(units: number, lowStockThreshold: number): StockStatus {
  if (units <= 0) return 'sold_out';
  return units <= lowStockThreshold ? 'low_stock' : 'in_stock';
}
