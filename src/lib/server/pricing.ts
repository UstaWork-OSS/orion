import type { ApiErrorCode, StockStatus, Totals } from '@/lib/contract';

// The shop's arithmetic, on integer cents only. Nothing here reads the
// database, so carts and orders share exactly the same rules.

export type ShippingRules = {
  shippingCents: number;
  freeShippingFromCents: number;
  vatPercent: number;
};

export type DiscountRules = {
  kind: 'percent' | 'fixed';
  percent: number | null;
  amountCents: number | null;
  minSubtotalCents: number;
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
export function discountProblem(rules: DiscountRules, subtotalCents: number, now: Date): DiscountProblem | null {
  if (!rules.isActive || (rules.startsAt && rules.startsAt > now)) return 'discount_invalid';
  if (rules.expiresAt && rules.expiresAt <= now) return 'discount_expired';
  if (rules.usageLimit !== null && rules.usedCount >= rules.usageLimit) return 'discount_used_up';
  if (subtotalCents <= 0 || subtotalCents < rules.minSubtotalCents) return 'discount_minimum';
  return null;
}

/** What a code takes off: never more than the goods cost. */
export function discountAmount(rules: DiscountRules, subtotalCents: number): number {
  const amount =
    rules.kind === 'percent' ? Math.round((subtotalCents * (rules.percent ?? 0)) / 100) : (rules.amountCents ?? 0);
  return Math.min(Math.max(amount, 0), subtotalCents);
}

/** The VAT already inside a price that includes it. */
export function vatIncluded(totalCents: number, vatPercent: number): number {
  return Math.round((totalCents * vatPercent) / (100 + vatPercent));
}

/** Free shipping is judged on what the goods cost after the discount. */
export function calculateTotals(subtotalCents: number, discountCents: number, rules: ShippingRules): Totals {
  const goods = subtotalCents - discountCents;
  const free = subtotalCents === 0 || goods >= rules.freeShippingFromCents;
  const shippingCents = free ? 0 : rules.shippingCents;
  const totalCents = goods + shippingCents;
  return {
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents,
    vatIncludedCents: vatIncluded(totalCents, rules.vatPercent),
  };
}

/** How much more to buy for free shipping; 0 once it is free. */
export function untilFreeShipping(goodsCents: number, rules: ShippingRules): number {
  if (rules.shippingCents === 0) return 0;
  return Math.max(0, rules.freeShippingFromCents - goodsCents);
}

export function stockStatus(units: number, lowStockThreshold: number): StockStatus {
  if (units <= 0) return 'sold_out';
  return units <= lowStockThreshold ? 'low_stock' : 'in_stock';
}
