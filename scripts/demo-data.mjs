// The product's demo data: what a preview shows so people can try every
// screen. This is the one place it goes; each task that adds a screen adds the
// rows it needs here (demo data is part of a task's acceptance).
//
// It runs inside the transaction of scripts/demo.mjs, on previews only, and
// again when a preview's data is reset, so it must be idempotent: insert with
// ON CONFLICT DO NOTHING (or check first) and never fail when there is
// nothing to add. A live site never runs it.
//
// The catalogue itself comes from db/migrations, because live sites open with
// it too. Here are sample orders, one or more in every status. Track them with
// their code and demo@example.com.

const EMAIL = 'demo@example.com';

// events: [status, hours after the order was placed]; the last is its status.
const ORDERS = [
  {
    code: 'ORN-DEMO0001', hoursAgo: 3, lang: 'tr', name: 'Deniz Örnek', payment: 'bank_transfer',
    items: [['MUG-1-SAND', 2], ['CARAFE-1', 1]],
    events: [['pending', 0]],
  },
  {
    code: 'ORN-DEMO0002', hoursAgo: 27, lang: 'en', name: 'Alex Sample', payment: 'bank_transfer',
    items: [['LAMP-1', 1]],
    events: [['pending', 0], ['paid', 5]],
  },
  {
    code: 'ORN-DEMO0003', hoursAgo: 50, lang: 'tr', name: 'Ece Örnek', payment: 'bank_transfer', discount: 'WELCOME10',
    items: [['CLOTH-1-NATURAL-220', 1], ['NAPKIN-1-NATURAL', 1]],
    events: [['pending', 0], ['paid', 3], ['packed', 26]],
  },
  {
    code: 'ORN-DEMO0004', hoursAgo: 98, lang: 'tr', name: 'Mert Örnek', payment: 'cash_on_delivery',
    items: [['THROW-1-NATURAL', 1], ['CANDLE-1-180', 2]],
    events: [['pending', 0], ['packed', 20], ['shipped', 44]],
    carrier: 'Örnek Kargo', tracking: 'DEMO-TR-100004',
  },
  {
    code: 'ORN-DEMO0005', hoursAgo: 220, lang: 'en', name: 'Robin Sample', payment: 'bank_transfer',
    items: [['MIRROR-1-BRASS-60', 1], ['VASE-1-WHITE-S', 1]],
    events: [['pending', 0], ['paid', 4], ['packed', 25], ['shipped', 48], ['delivered', 99]],
    carrier: 'Örnek Kargo', tracking: 'DEMO-TR-100005',
  },
  {
    code: 'ORN-DEMO0006', hoursAgo: 145, lang: 'tr', name: 'Selin Örnek', payment: 'bank_transfer',
    items: [['TOWEL-1-WHITE-HAND', 2]],
    events: [['pending', 0], ['cancelled', 72]],
  },
];

/** An order's items as the catalogue has them now; null when one is gone. */
async function readItems(client, wanted) {
  const { rows } = await client.query(
    `SELECT v.id AS variant_id, w.position::integer AS position, p.slug AS product_slug, v.sku, p.title_en, p.title_tr,
            k.label_en AS color_en, k.label_tr AS color_tr, z.label_en AS size_en, z.label_tr AS size_tr,
            coalesce(m.alt_en, p.title_en) AS image_alt_en, coalesce(m.alt_tr, p.title_tr) AS image_alt_tr,
            v.price_kurus AS unit_price_kurus, w.quantity
     FROM unnest($1::text[], $2::integer[]) WITH ORDINALITY AS w (sku, quantity, position)
     JOIN product_variants v ON v.sku = w.sku
     JOIN products p ON p.id = v.product_id
     LEFT JOIN product_colors k ON k.product_id = p.id AND k.key = v.color_key
     LEFT JOIN product_sizes z ON z.product_id = p.id AND z.key = v.size_key
     LEFT JOIN product_images m ON m.product_id = p.id AND m.view = 'main'
     ORDER BY w.position`,
    [wanted.map(([sku]) => sku), wanted.map(([, quantity]) => quantity)],
  );
  return rows.length === wanted.length ? rows : null;
}

async function addOrder(client, order, settings) {
  const items = await readItems(client, order.items);
  if (!items) return;
  const { rows: discounts } = await client.query(
    `SELECT id, code, percent FROM discounts WHERE code = $1 AND kind = 'percent'`,
    [order.discount ?? null],
  );
  const discount = discounts[0];
  const subtotal = items.reduce((sum, item) => sum + item.unit_price_kurus * item.quantity, 0);
  const off = discount ? Math.round((subtotal * discount.percent) / 100) : 0;
  const shipping = subtotal - off >= settings.free_shipping_from_kurus ? 0 : settings.shipping_kurus;
  const total = subtotal - off + shipping;
  const vat = Math.round((total * settings.vat_percent) / (100 + settings.vat_percent));
  const [status, lastHours] = order.events[order.events.length - 1];

  const { rows } = await client.query(
    `INSERT INTO orders (
       code, idempotency_key, status, lang, email, full_name, phone, address_line, district, city, postal_code,
       payment_method, discount_id, discount_code, subtotal_kurus, discount_kurus, shipping_kurus, total_kurus,
       vat_included_kurus, carrier, tracking_number, created_at, updated_at)
     VALUES ($1, gen_random_uuid(), $2, $3, $4, $5, '+90 500 000 00 00', 'Örnek Sok. No: 1', 'Kadıköy', 'İstanbul',
       '34000', $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
       now() - make_interval(hours => $16), now() - make_interval(hours => $17))
     ON CONFLICT DO NOTHING RETURNING id, created_at`,
    [
      order.code, status, order.lang, EMAIL, order.name, order.payment, discount?.id ?? null, discount?.code ?? null,
      subtotal, off, shipping, total, vat, order.carrier ?? null, order.tracking ?? null,
      order.hoursAgo, order.hoursAgo - lastHours,
    ],
  );
  if (!rows[0]) return;

  await client.query(
    `INSERT INTO order_items (
       order_id, variant_id, position, product_slug, sku, title_en, title_tr, color_en, color_tr, size_en, size_tr,
       image_alt_en, image_alt_tr, unit_price_kurus, quantity, line_total_kurus)
     SELECT $1, variant_id, position, product_slug, sku, title_en, title_tr, color_en, color_tr, size_en, size_tr,
       image_alt_en, image_alt_tr, unit_price_kurus, quantity, unit_price_kurus::bigint * quantity
     FROM jsonb_populate_recordset(NULL::order_items, $2::jsonb)`,
    [rows[0].id, JSON.stringify(items)],
  );
  await client.query(
    `INSERT INTO order_events (order_id, status, at)
     SELECT $1, e.status, $2::timestamptz + make_interval(hours => e.hours)
     FROM unnest($3::text[], $4::integer[]) WITH ORDINALITY AS e (status, hours, position)
     ORDER BY e.position`,
    [rows[0].id, rows[0].created_at, order.events.map(([name]) => name), order.events.map(([, hours]) => hours)],
  );
  if (discount) await client.query('UPDATE discounts SET used_count = used_count + 1 WHERE id = $1', [discount.id]);
}

// client:   a connected pg client inside a transaction.
// accounts: the demo accounts by role ({} without sign-in).
export async function demoData(client, accounts) {
  void accounts;
  const { rows } = await client.query('SELECT shipping_kurus, free_shipping_from_kurus, vat_percent FROM settings');
  if (!rows[0]) return;
  for (const order of ORDERS) await addOrder(client, order, rows[0]);
}
