import type { PoolClient } from 'pg';
import type { Cart, CartLine, Localized } from '@/lib/contract';
import { db } from '@/lib/db';
import { hashCartToken, newCartToken } from './cartCookie';
import { ApiFailure } from './http';
import { calculateTotals, discountAmount, discountProblem, untilFreeShipping, type DiscountRules } from './pricing';
import { readShopRules, type Queryable, type ShopRules } from './settings';
import { inTransaction } from './transaction';
import { isUuid, MAX_QUANTITY } from './validation';

const MAX_LINES = 50;
/** Longer than the cookie lives, so nobody can still be using such a cart. */
const ABANDONED_AFTER_DAYS = 60;

export type CartItem = {
  variantId: string;
  sku: string;
  productSlug: string;
  title: Localized;
  color: Localized | null;
  size: Localized | null;
  imageAlt: Localized | null;
  unitPriceKurus: number;
  quantity: number;
  /** 0 as well when the variant or its product is no longer for sale. */
  available: number;
};

export type CartDiscount = DiscountRules & { id: string; code: string };

function toLine(item: CartItem): CartLine {
  const { variantId, productSlug, title, color, size, unitPriceKurus, quantity, available } = item;
  return {
    variantId,
    productSlug,
    title,
    color,
    size,
    image: { slug: productSlug, view: 'main', alt: item.imageAlt ?? title },
    unitPriceKurus,
    quantity,
    lineTotalKurus: unitPriceKurus * quantity,
    available,
    problem: available <= 0 ? 'sold_out' : quantity > available ? 'insufficient_stock' : null,
  };
}

/** Works a cart out from what the database says now; nothing in it is stored. */
export function evaluateCart(items: CartItem[], discount: CartDiscount | null, rules: ShopRules, now: Date): Cart {
  const lines = items.map(toLine);
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotalKurus, 0);
  const usable = discount !== null && discountProblem(discount, subtotal, now) === null;
  const amountKurus = usable ? discountAmount(discount, subtotal) : 0;
  const totals = calculateTotals(subtotal, amountKurus, rules);
  return {
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    discount: usable ? { code: discount.code, amountKurus } : null,
    removedDiscountCode: discount && !usable ? discount.code : null,
    totals,
    untilFreeShippingKurus: untilFreeShipping(subtotal - amountKurus, rules),
    freeShippingFromKurus: rules.freeShippingFromKurus,
    canCheckout: lines.length > 0 && totals.totalKurus > 0 && lines.every((line) => line.problem === null),
  };
}

const DISCOUNT_COLUMNS = `
  d.id, d.code, d.kind, d.percent, d.amount_kurus AS "amountKurus", d.min_subtotal_kurus AS "minSubtotalKurus",
  d.starts_at AS "startsAt", d.expires_at AS "expiresAt", d.usage_limit AS "usageLimit",
  d.used_count AS "usedCount", d.is_active AS "isActive"`;

export type LoadedCart = { cart: Cart; items: CartItem[]; discount: CartDiscount | null };

/** Reads a cart; inside a transaction, as the locks held there leave it. */
export async function loadCart(on: Queryable, cartId: string | null): Promise<LoadedCart> {
  const rules = await readShopRules(on);
  if (!cartId) return { cart: evaluateCart([], null, rules, new Date()), items: [], discount: null };
  const { rows: items } = await on.query<CartItem>(
    `SELECT v.id AS "variantId", v.sku, p.slug AS "productSlug",
            jsonb_build_object('en', p.title_en, 'tr', p.title_tr) AS title,
            CASE WHEN k.key IS NOT NULL THEN jsonb_build_object('en', k.label_en, 'tr', k.label_tr) END AS color,
            CASE WHEN z.key IS NOT NULL THEN jsonb_build_object('en', z.label_en, 'tr', z.label_tr) END AS size,
            CASE WHEN m.id IS NOT NULL THEN jsonb_build_object('en', m.alt_en, 'tr', m.alt_tr) END AS "imageAlt",
            v.price_kurus AS "unitPriceKurus", i.quantity,
            CASE WHEN v.is_active AND p.status = 'active' THEN v.stock ELSE 0 END AS available
     FROM cart_items i
     JOIN product_variants v ON v.id = i.variant_id
     JOIN products p ON p.id = v.product_id
     LEFT JOIN product_colors k ON k.product_id = p.id AND k.key = v.color_key
     LEFT JOIN product_sizes z ON z.product_id = p.id AND z.key = v.size_key
     LEFT JOIN product_images m ON m.product_id = p.id AND m.view = 'main'
     WHERE i.cart_id = $1
     ORDER BY i.added_at, v.id`,
    [cartId],
  );
  const { rows: discounts } = await on.query<CartDiscount>(
    `SELECT ${DISCOUNT_COLUMNS} FROM carts c JOIN discounts d ON d.id = c.discount_id WHERE c.id = $1`,
    [cartId],
  );
  const discount = discounts[0] ?? null;
  return { cart: evaluateCart(items, discount, rules, new Date()), items, discount };
}

/** Finds the token's cart and holds it until the transaction ends. */
export async function lockCart(client: PoolClient, token: string | null): Promise<string | null> {
  if (!token) return null;
  const { rows } = await client.query<{ id: string }>('SELECT id FROM carts WHERE token_hash = $1 FOR UPDATE', [
    hashCartToken(token),
  ]);
  return rows[0]?.id ?? null;
}

async function createCart(client: PoolClient): Promise<{ id: string; token: string }> {
  await client.query(
    `DELETE FROM carts WHERE id IN (
       SELECT id FROM carts WHERE updated_at < now() - make_interval(days => $1)
       ORDER BY updated_at LIMIT 20 FOR UPDATE SKIP LOCKED)`,
    [ABANDONED_AFTER_DAYS],
  );
  const token = newCartToken();
  const { rows } = await client.query<{ id: string }>('INSERT INTO carts (token_hash) VALUES ($1) RETURNING id', [
    hashCartToken(token),
  ]);
  return { id: rows[0].id, token };
}

/** The cart after a change. A code that stopped being valid is taken off it. */
async function settle(client: PoolClient, cartId: string | null): Promise<Cart> {
  const { cart } = await loadCart(client, cartId);
  if (cartId) {
    await client.query(
      `UPDATE carts SET updated_at = now(), discount_id = CASE WHEN $2::boolean THEN NULL ELSE discount_id END
       WHERE id = $1`,
      [cartId, cart.removedDiscountCode !== null],
    );
  }
  return cart;
}

export async function getCart(token: string | null): Promise<Cart> {
  if (!token) return (await loadCart(db(), null)).cart;
  const { rows } = await db().query<{ id: string }>('SELECT id FROM carts WHERE token_hash = $1', [
    hashCartToken(token),
  ]);
  return (await loadCart(db(), rows[0]?.id ?? null)).cart;
}

/** Adds to what the cart holds already, starting a cart when there is none. */
export async function addItem(
  token: string | null,
  variantId: string,
  quantity: number,
): Promise<{ cart: Cart; token: string }> {
  return inTransaction(async (client) => {
    const cartId = await lockCart(client, token);
    const { rows } = await client.query<{ stock: number; held: number; lines: number }>(
      `SELECT v.stock,
              coalesce((SELECT i.quantity FROM cart_items i WHERE i.cart_id = $2 AND i.variant_id = v.id), 0) AS held,
              (SELECT count(*)::integer FROM cart_items i WHERE i.cart_id = $2) AS lines
       FROM product_variants v JOIN products p ON p.id = v.product_id
       WHERE v.id = $1 AND v.is_active AND p.status = 'active'`,
      [variantId, cartId],
    );
    const variant = rows[0];
    if (!variant) throw new ApiFailure('not_found');
    const wanted = variant.held + quantity;
    if (wanted > variant.stock) {
      throw new ApiFailure('out_of_stock', { cart: (await loadCart(client, cartId)).cart });
    }
    if (wanted > MAX_QUANTITY) throw new ApiFailure('invalid_input', { fields: { quantity: 'invalid' } });
    if (variant.held === 0 && variant.lines >= MAX_LINES) {
      throw new ApiFailure('invalid_input', { fields: { variantId: 'invalid' } });
    }
    const own = cartId && token ? { id: cartId, token } : await createCart(client);
    await client.query(
      `INSERT INTO cart_items (cart_id, variant_id, quantity) VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, variant_id) DO UPDATE SET quantity = excluded.quantity`,
      [own.id, variantId, wanted],
    );
    return { cart: await settle(client, own.id), token: own.token };
  });
}

/** Sets a line's quantity. Going down is always allowed, even above stock. */
export async function setQuantity(token: string | null, variantId: string, quantity: number): Promise<Cart> {
  if (!isUuid(variantId)) throw new ApiFailure('not_found');
  return inTransaction(async (client) => {
    const cartId = await lockCart(client, token);
    const loaded = await loadCart(client, cartId);
    const item = loaded.items.find((candidate) => candidate.variantId === variantId.toLowerCase());
    if (!item) throw new ApiFailure('not_found');
    if (quantity > item.available && quantity >= item.quantity) {
      throw new ApiFailure('out_of_stock', { cart: loaded.cart });
    }
    await client.query('UPDATE cart_items SET quantity = $3 WHERE cart_id = $1 AND variant_id = $2', [
      cartId,
      item.variantId,
      quantity,
    ]);
    return settle(client, cartId);
  });
}

/** Removing what is not there is no error, so a repeated click is harmless. */
export async function removeItem(token: string | null, variantId: string): Promise<Cart> {
  return inTransaction(async (client) => {
    const cartId = await lockCart(client, token);
    if (cartId && isUuid(variantId)) {
      await client.query('DELETE FROM cart_items WHERE cart_id = $1 AND variant_id = $2', [cartId, variantId]);
    }
    return settle(client, cartId);
  });
}

/** Puts a code on the cart in place of any other; a refused one changes nothing. */
export async function applyDiscount(token: string | null, code: string): Promise<Cart> {
  return inTransaction(async (client) => {
    const cartId = await lockCart(client, token);
    const { rows } = await client.query<CartDiscount>(`SELECT ${DISCOUNT_COLUMNS} FROM discounts d WHERE d.code = $1`, [
      code,
    ]);
    if (!rows[0]) throw new ApiFailure('discount_invalid');
    const { cart } = await loadCart(client, cartId);
    const problem = discountProblem(rows[0], cart.totals.subtotalKurus, new Date());
    if (problem) throw new ApiFailure(problem);
    await client.query('UPDATE carts SET discount_id = $2 WHERE id = $1', [cartId, rows[0].id]);
    return settle(client, cartId);
  });
}

export async function removeDiscount(token: string | null): Promise<Cart> {
  return inTransaction(async (client) => {
    const cartId = await lockCart(client, token);
    if (cartId) await client.query('UPDATE carts SET discount_id = NULL WHERE id = $1', [cartId]);
    return settle(client, cartId);
  });
}
