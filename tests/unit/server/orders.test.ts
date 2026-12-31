import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { evaluateCart, type CartDiscount, type CartItem } from '@/lib/server/cart';
import { assertOrderable, newOrderCode } from '@/lib/server/orders';
import { ORDER_CODE, readReceipt, signReceipt } from '@/lib/server/receipt';

const rules = { shippingKurus: 8990, freeShippingFromKurus: 150000, vatPercent: 20, lowStockThreshold: 5 };
const now = new Date('2026-01-15T12:00:00Z');

function item(change: Partial<CartItem> = {}): CartItem {
  return {
    variantId: 'v1', sku: 'MUG', productSlug: 'speckled-mug', title: { en: 'Mug', tr: 'Kupa' }, color: null, size: null,
    imageAlt: null, unitPriceKurus: 42000, quantity: 2, available: 10, ...change,
  };
}

const expired: CartDiscount = {
  id: 'd1', code: 'SPRING25', kind: 'percent', percent: 25, amountKurus: null, minSubtotalKurus: 0, startsAt: null,
  expiresAt: new Date('2025-06-01'), usageLimit: null, usedCount: 0, isActive: true,
};

describe('a cart', () => {
  it('is worked out from present prices and codes', () => {
    const cart = evaluateCart([item()], { ...expired, expiresAt: null }, rules, now);
    expect(cart.totals.totalKurus).toBe(84000 - 21000 + 8990);
    expect(cart.discount).toEqual({ code: 'SPRING25', amountKurus: 21000 });
    expect(cart.itemCount).toBe(2);
    expect(cart.canCheckout).toBe(true);
  });

  it('drops a code that ended and says which', () => {
    const cart = evaluateCart([item()], expired, rules, now);
    expect(cart.discount).toBeNull();
    expect(cart.removedDiscountCode).toBe('SPRING25');
    expect(cart.totals.discountKurus).toBe(0);
  });

  it('cannot be ordered while a line cannot be supplied', () => {
    expect(evaluateCart([item({ available: 1 })], null, rules, now).lines[0].problem).toBe('insufficient_stock');
    const soldOut = evaluateCart([item({ available: 0 })], null, rules, now);
    expect(soldOut.lines[0].problem).toBe('sold_out');
    expect(soldOut.canCheckout).toBe(false);
    expect(() => assertOrderable({ cart: soldOut }, soldOut.totals.totalKurus)).toThrow('out_of_stock');
  });

  it('is only ordered at the total the buyer saw', () => {
    const cart = evaluateCart([item()], null, rules, now);
    expect(() => assertOrderable({ cart }, cart.totals.totalKurus)).not.toThrow();
    expect(() => assertOrderable({ cart }, 1)).toThrow('cart_changed');
    expect(() => assertOrderable({ cart: evaluateCart([], null, rules, now) }, 0)).toThrow('cart_empty');
  });

  it('is never ordered for nothing', () => {
    const free = { ...rules, shippingKurus: 0 };
    const cart = evaluateCart([item()], { ...expired, expiresAt: null, percent: 100 }, free, now);
    expect(cart.canCheckout).toBe(false);
    expect(() => assertOrderable({ cart }, 0)).toThrow('discount_invalid');
  });
});

describe('an order code', () => {
  it('has eight characters that are not misread', () => {
    for (let i = 0; i < 200; i += 1) {
      const code = newOrderCode();
      expect(code).toMatch(/^ORN-[A-HJKMNP-Z2-9]{8}$/);
      expect(code).toMatch(ORDER_CODE);
    }
  });
});

describe('a receipt', () => {
  const key = randomBytes(32);
  const later = new Date(now.getTime() + 60_000);
  const receipt = signReceipt(['ORN-AAAABBBB', 'ORN-CCCCDDDD'], later, key);

  it('proves the orders it was signed for', () => {
    expect(readReceipt(receipt, now, key)).toEqual(['ORN-AAAABBBB', 'ORN-CCCCDDDD']);
  });

  it('proves nothing once altered, ended or signed with another key', () => {
    expect(readReceipt(receipt.replace('AAAABBBB', 'EEEEFFFF'), now, key)).toEqual([]);
    expect(readReceipt(receipt, later, key)).toEqual([]);
    expect(readReceipt(receipt, now, randomBytes(32))).toEqual([]);
    expect(readReceipt(`${receipt}.x`, now, key)).toEqual([]);
    expect(readReceipt('ORN-AAAABBBB', now, key)).toEqual([]);
    expect(readReceipt(null, now, key)).toEqual([]);
  });
});
