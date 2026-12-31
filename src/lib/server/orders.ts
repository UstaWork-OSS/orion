import { randomInt } from 'node:crypto';
import type { PoolClient } from 'pg';
import type {
  CreateOrderRequest,
  OrderConfirmation,
  OrderLine,
  OrderStatus,
  PaymentMethod,
  Totals,
  TrackingRequest,
  TrackingResult,
} from '@/lib/contract';
import { db } from '@/lib/db';
import { loadCart, lockCart, type LoadedCart } from './cart';
import { ApiFailure } from './http';
import { ORDER_CODE } from './receipt';
import { readBankDetails } from './settings';
import { inTransaction } from './transaction';

// Without 0, O, 1, I and L, which are easily misread.
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function newOrderCode(): string {
  let code = 'ORN-';
  for (let i = 0; i < 8; i += 1) code += CODE_LETTERS[randomInt(CODE_LETTERS.length)];
  return code;
}

/** Refuses a cart that cannot be bought, or that is not what the buyer saw. */
export function assertOrderable({ cart }: Pick<LoadedCart, 'cart'>, expectedTotalKurus: number): void {
  if (cart.lines.length === 0) throw new ApiFailure('cart_empty');
  if (cart.lines.some((line) => line.problem !== null)) throw new ApiFailure('out_of_stock', { cart });
  if (cart.totals.totalKurus !== expectedTotalKurus) throw new ApiFailure('cart_changed', { cart });
  // Only a code can bring a total down to nothing.
  if (cart.totals.totalKurus <= 0) throw new ApiFailure('discount_invalid');
}

/**
 * Places an order for the cart. The cart's lock makes a double click wait, and
 * the variants' and the code's locks do the same for other buyers, so what is
 * checked here still holds when it is saved.
 */
export async function createOrder(
  token: string | null,
  request: CreateOrderRequest,
): Promise<{ code: string; created: boolean }> {
  try {
    return await inTransaction(async (client) => {
      const cartId = await lockCart(client, token);
      const { rows: placed } = await client.query<{ code: string; cart_id: string | null }>(
        'SELECT code, cart_id FROM orders WHERE idempotency_key = $1',
        [request.idempotencyKey],
      );
      if (placed[0]) {
        if (!cartId || placed[0].cart_id !== cartId) throw new ApiFailure('idempotency_conflict');
        return { code: placed[0].code, created: false };
      }
      if (!cartId) throw new ApiFailure('cart_empty');

      // Always in the order of their ids, so two orders never wait for each other.
      await client.query(
        `SELECT id FROM product_variants
         WHERE id IN (SELECT variant_id FROM cart_items WHERE cart_id = $1)
         ORDER BY id FOR NO KEY UPDATE`,
        [cartId],
      );
      await client.query(
        `SELECT id FROM discounts WHERE id = (SELECT discount_id FROM carts WHERE id = $1) FOR NO KEY UPDATE`,
        [cartId],
      );
      const loaded = await loadCart(client, cartId);
      assertOrderable(loaded, request.expectedTotalKurus);
      return { code: await saveOrder(client, cartId, loaded, request), created: true };
    });
  } catch (error) {
    // Another cart used the same key at the same moment.
    const { code, constraint } = error as { code?: string; constraint?: string };
    if (code === '23505' && constraint === 'orders_idempotency_key_key') throw new ApiFailure('idempotency_conflict');
    throw error;
  }
}

async function saveOrder(
  client: PoolClient,
  cartId: string,
  { cart, items, discount }: LoadedCart,
  request: CreateOrderRequest,
): Promise<string> {
  const { totals } = cart;
  const used = cart.discount ? discount : null;
  let order: { id: string; code: string } | undefined;
  while (!order) {
    const { rows } = await client.query<{ id: string; code: string }>(
      `INSERT INTO orders (
         code, cart_id, idempotency_key, lang, email, full_name, phone, address_line, district, city, postal_code,
         note, payment_method, discount_id, discount_code,
         subtotal_kurus, discount_kurus, shipping_kurus, total_kurus, vat_included_kurus)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
       ON CONFLICT (code) DO NOTHING RETURNING id, code`,
      [
        newOrderCode(), cartId, request.idempotencyKey, request.lang, request.email, request.fullName, request.phone,
        request.addressLine, request.district, request.city, request.postalCode, request.note || null,
        request.paymentMethod, used?.id ?? null, used?.code ?? null,
        totals.subtotalKurus, totals.discountKurus, totals.shippingKurus, totals.totalKurus, totals.vatIncludedKurus,
      ],
    );
    order = rows[0];
  }

  const snapshot = items.map((item, index) => ({
    variant_id: item.variantId,
    position: index + 1,
    product_slug: item.productSlug,
    sku: item.sku,
    title_en: item.title.en,
    title_tr: item.title.tr,
    color_en: item.color?.en ?? null,
    color_tr: item.color?.tr ?? null,
    size_en: item.size?.en ?? null,
    size_tr: item.size?.tr ?? null,
    image_alt_en: (item.imageAlt ?? item.title).en,
    image_alt_tr: (item.imageAlt ?? item.title).tr,
    unit_price_kurus: item.unitPriceKurus,
    quantity: item.quantity,
  }));
  await client.query(
    `INSERT INTO order_items (
       order_id, variant_id, position, product_slug, sku, title_en, title_tr, color_en, color_tr, size_en, size_tr,
       image_alt_en, image_alt_tr, unit_price_kurus, quantity, line_total_kurus)
     SELECT $1, variant_id, position, product_slug, sku, title_en, title_tr, color_en, color_tr, size_en, size_tr,
       image_alt_en, image_alt_tr, unit_price_kurus, quantity, unit_price_kurus::bigint * quantity
     FROM jsonb_to_recordset($2::jsonb) AS s (
       variant_id uuid, position integer, product_slug text, sku text, title_en text, title_tr text,
       color_en text, color_tr text, size_en text, size_tr text, image_alt_en text, image_alt_tr text,
       unit_price_kurus integer, quantity integer)`,
    [order.id, JSON.stringify(snapshot)],
  );
  await client.query(`INSERT INTO order_events (order_id, status) VALUES ($1, 'pending')`, [order.id]);
  await client.query(
    `UPDATE product_variants v SET stock = v.stock - i.quantity, updated_at = now()
     FROM cart_items i WHERE i.cart_id = $1 AND i.variant_id = v.id`,
    [cartId],
  );
  if (used) await client.query('UPDATE discounts SET used_count = used_count + 1 WHERE id = $1', [used.id]);
  await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
  await client.query('UPDATE carts SET discount_id = NULL, updated_at = now() WHERE id = $1', [cartId]);
  return order.code;
}

// What a confirmation and a tracking answer both show.
const SUMMARY_COLUMNS = `
  o.code, o.status, o.created_at AS "createdAt", o.payment_method AS "paymentMethod",
  jsonb_build_object(
    'subtotalKurus', o.subtotal_kurus, 'discountKurus', o.discount_kurus, 'shippingKurus', o.shipping_kurus,
    'totalKurus', o.total_kurus, 'vatIncludedKurus', o.vat_included_kurus) AS totals,
  (SELECT coalesce(jsonb_agg(jsonb_build_object(
            'productSlug', i.product_slug,
            'title', jsonb_build_object('en', i.title_en, 'tr', i.title_tr),
            'color', CASE WHEN i.color_en IS NOT NULL THEN jsonb_build_object('en', i.color_en, 'tr', i.color_tr) END,
            'size', CASE WHEN i.size_en IS NOT NULL THEN jsonb_build_object('en', i.size_en, 'tr', i.size_tr) END,
            'image', jsonb_build_object('slug', i.product_slug, 'view', 'main',
              'alt', jsonb_build_object('en', i.image_alt_en, 'tr', i.image_alt_tr)),
            'unitPriceKurus', i.unit_price_kurus, 'quantity', i.quantity, 'lineTotalKurus', i.line_total_kurus)
            ORDER BY i.position), '[]')
   FROM order_items i WHERE i.order_id = o.id) AS lines`;

type SummaryRow = {
  code: string;
  status: OrderStatus;
  createdAt: Date;
  paymentMethod: PaymentMethod;
  totals: Totals;
  lines: OrderLine[];
};

type ConfirmationRow = SummaryRow &
  Omit<OrderConfirmation, keyof SummaryRow | 'bankTransfer'>;

/** An order with the buyer's details: the caller has checked the receipt. */
export async function getOrderConfirmation(code: string): Promise<OrderConfirmation | null> {
  if (!ORDER_CODE.test(code)) return null;
  const { rows } = await db().query<ConfirmationRow>(
    `SELECT ${SUMMARY_COLUMNS}, o.email, o.full_name AS "fullName", o.phone, o.address_line AS "addressLine",
            o.district, o.city, o.postal_code AS "postalCode", o.discount_code AS "discountCode"
     FROM orders o WHERE o.code = $1`,
    [code],
  );
  const order = rows[0];
  if (!order) return null;
  const bankTransfer = order.paymentMethod === 'bank_transfer' ? await readBankDetails(db(), order.code) : null;
  return { ...order, createdAt: order.createdAt.toISOString(), bankTransfer };
}

type TrackingRow = SummaryRow & { id: string; carrier: string | null; trackingNumber: string | null };

/** An order's progress; null alike for an unknown code and a wrong email. */
export async function trackOrder({ code, email }: TrackingRequest): Promise<TrackingResult | null> {
  const { rows } = await db().query<TrackingRow>(
    `SELECT ${SUMMARY_COLUMNS}, o.id, o.carrier, o.tracking_number AS "trackingNumber"
     FROM orders o WHERE o.code = $1 AND lower(o.email) = lower($2)`,
    [code, email],
  );
  if (!rows[0]) return null;
  const { id, createdAt, ...order } = rows[0];
  const { rows: events } = await db().query<{ status: OrderStatus; at: Date }>(
    'SELECT status, at FROM order_events WHERE order_id = $1 ORDER BY at, id',
    [id],
  );
  return {
    ...order,
    createdAt: createdAt.toISOString(),
    events: events.map(({ status, at }) => ({ status, at: at.toISOString() })),
  };
}
