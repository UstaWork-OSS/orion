-- One language and US dollars. Money columns are named for cents, every text has
-- one English column, and the sample shop is priced in dollars.
--
-- Only sample values that nobody has changed are replaced: each is matched with
-- the value 0003 or 0004 gave it. Buyers' orders and carts keep every row and
-- every amount. The renames replace the names the previous version of the
-- application reads, so it has to be released together with this file.
SET LOCAL lock_timeout = '5s';

-- The sample orders were priced in the old currency: scripts/demo-data.mjs adds
-- them again. A real code never has a 0, so these can only be samples. Their
-- items and events go with them.
UPDATE discounts d
SET used_count = greatest(d.used_count - o.uses, 0)
FROM (
  SELECT discount_id, count(*)::integer AS uses FROM orders
  WHERE code ~ '^ORN-DEMO000[1-6]$' AND email = 'demo@example.com'
  GROUP BY discount_id
) o
WHERE d.id = o.discount_id;

DELETE FROM orders WHERE code ~ '^ORN-DEMO000[1-6]$' AND email = 'demo@example.com';

-- Money.
ALTER TABLE settings RENAME COLUMN shipping_kurus TO shipping_cents;
ALTER TABLE settings RENAME COLUMN free_shipping_from_kurus TO free_shipping_from_cents;
ALTER TABLE product_variants RENAME COLUMN price_kurus TO price_cents;
ALTER TABLE product_variants RENAME COLUMN compare_at_kurus TO compare_at_cents;
ALTER TABLE discounts RENAME COLUMN amount_kurus TO amount_cents;
ALTER TABLE discounts RENAME COLUMN min_subtotal_kurus TO min_subtotal_cents;
ALTER TABLE orders RENAME COLUMN subtotal_kurus TO subtotal_cents;
ALTER TABLE orders RENAME COLUMN discount_kurus TO discount_cents;
ALTER TABLE orders RENAME COLUMN shipping_kurus TO shipping_cents;
ALTER TABLE orders RENAME COLUMN total_kurus TO total_cents;
ALTER TABLE orders RENAME COLUMN vat_included_kurus TO vat_included_cents;
ALTER TABLE order_items RENAME COLUMN unit_price_kurus TO unit_price_cents;
ALTER TABLE order_items RENAME COLUMN line_total_kurus TO line_total_cents;

-- Text. The searched text is built from both languages, so it goes first.
ALTER TABLE products DROP COLUMN search_text;

ALTER TABLE settings
  DROP COLUMN tagline_tr, DROP COLUMN delivery_terms_tr, DROP COLUMN return_terms_tr;
ALTER TABLE settings RENAME COLUMN tagline_en TO tagline;
ALTER TABLE settings RENAME COLUMN delivery_terms_en TO delivery_terms;
ALTER TABLE settings RENAME COLUMN return_terms_en TO return_terms;

ALTER TABLE categories DROP COLUMN title_tr;
ALTER TABLE categories RENAME COLUMN title_en TO title;

ALTER TABLE products
  DROP COLUMN title_tr, DROP COLUMN description_tr, DROP COLUMN materials_tr,
  DROP COLUMN care_tr, DROP COLUMN dimensions_tr;
ALTER TABLE products RENAME COLUMN title_en TO title;
ALTER TABLE products RENAME COLUMN description_en TO description;
ALTER TABLE products RENAME COLUMN materials_en TO materials;
ALTER TABLE products RENAME COLUMN care_en TO care;
ALTER TABLE products RENAME COLUMN dimensions_en TO dimensions;

ALTER TABLE collections DROP COLUMN title_tr, DROP COLUMN description_tr;
ALTER TABLE collections RENAME COLUMN title_en TO title;
ALTER TABLE collections RENAME COLUMN description_en TO description;

ALTER TABLE product_colors DROP COLUMN label_tr;
ALTER TABLE product_colors RENAME COLUMN label_en TO label;
ALTER TABLE product_sizes DROP COLUMN label_tr;
ALTER TABLE product_sizes RENAME COLUMN label_en TO label;
ALTER TABLE product_images DROP COLUMN alt_tr;
ALTER TABLE product_images RENAME COLUMN alt_en TO alt;

ALTER TABLE order_items
  DROP COLUMN title_tr, DROP COLUMN color_tr, DROP COLUMN size_tr, DROP COLUMN image_alt_tr;
ALTER TABLE order_items RENAME COLUMN title_en TO title;
ALTER TABLE order_items RENAME COLUMN color_en TO color;
ALTER TABLE order_items RENAME COLUMN size_en TO size;
ALTER TABLE order_items RENAME COLUMN image_alt_en TO image_alt;

ALTER TABLE orders DROP COLUMN lang;
ALTER TABLE orders RENAME COLUMN district TO region;

-- Searched text without capitals. src/lib/server/search.ts lower-cases what a
-- person types in the same way.
ALTER TABLE products ADD COLUMN search_text text GENERATED ALWAYS AS (
  lower(title || ' ' || description || ' ' || materials)
) STORED;

-- PostgreSQL named the constraints after the old columns, from version 18 on
-- those for NOT NULL too.
DO $$
DECLARE
  c record;
BEGIN
  FOR c IN
    SELECT conrelid::regclass AS on_table, conname AS old_name,
           regexp_replace(
             replace(replace(conname, 'kurus', 'cents'), 'orders_district_', 'orders_region_'),
             '_en_not_null$', '_not_null') AS new_name
    FROM pg_constraint
    WHERE connamespace = 'public'::regnamespace AND conrelid <> 0
      AND (conname LIKE '%kurus%' OR conname LIKE 'orders\_district\_%' OR conname LIKE '%\_en\_not\_null')
  LOOP
    EXECUTE format('ALTER TABLE %s RENAME CONSTRAINT %I TO %I', c.on_table, c.old_name, c.new_name);
  END LOOP;
END $$;

-- Sample prices: what 0003 set, and the price in cents that takes its place.
WITH prices (sku, seeded, cents) AS (VALUES
  ('MUG-1-SAND', 42000, 2400), ('MUG-2-SAGE', 42000, 2400), ('MUG-3-CHARCOAL', 42000, 2400),
  ('PLATE-1-SAND', 59000, 2800), ('PLATE-2-CHARCOAL', 59000, 2800),
  ('BOWL-1-SAND', 129000, 6800), ('BOWL-2-SAGE', 129000, 6800),
  ('BOARD-1-M', 98000, 5400), ('BOARD-2-L', 139000, 7800),
  ('CARAFE-1', 64000, 3400),
  ('CLOTH-1-NATURAL-220', 245000, 12900), ('CLOTH-2-NATURAL-300', 325000, 16900),
  ('CLOTH-3-OLIVE-220', 245000, 12900), ('CLOTH-4-OLIVE-300', 325000, 16900),
  ('NAPKIN-1-NATURAL', 89000, 4800), ('NAPKIN-2-OLIVE', 89000, 4800), ('NAPKIN-3-TERRACOTTA', 89000, 4800),
  ('THROW-1-NATURAL', 289000, 14900), ('THROW-2-TERRACOTTA', 289000, 14900), ('THROW-3-CHARCOAL', 289000, 14900),
  ('CUSHION-1-NATURAL-45', 69000, 3900), ('CUSHION-2-NATURAL-70', 84000, 4900),
  ('CUSHION-3-TERRACOTTA-45', 69000, 3900), ('CUSHION-4-TERRACOTTA-70', 84000, 4900),
  ('TOWEL-1-WHITE-HAND', 34000, 1800), ('TOWEL-2-WHITE-BATH', 69000, 3800),
  ('TOWEL-3-SAGE-HAND', 34000, 1800), ('TOWEL-4-SAGE-BATH', 69000, 3800),
  ('LAMP-1', 495000, 18900),
  ('PENDANT-1-CLEAR-S', 385000, 15900), ('PENDANT-2-CLEAR-L', 540000, 22900),
  ('PENDANT-3-AMBER-S', 385000, 15900), ('PENDANT-4-AMBER-L', 540000, 22900),
  ('HOLDER-1-LOW', 64000, 2800), ('HOLDER-2-TALL', 98000, 4200),
  ('VASE-1-WHITE-S', 95000, 4600), ('VASE-2-WHITE-L', 165000, 8400),
  ('VASE-3-TERRACOTTA-S', 95000, 4600), ('VASE-4-TERRACOTTA-L', 165000, 8400),
  ('MIRROR-1-BRASS-60', 320000, 15900), ('MIRROR-2-BRASS-80', 460000, 22900),
  ('MIRROR-3-BLACK-60', 320000, 15900), ('MIRROR-4-BLACK-80', 460000, 22900),
  ('CANDLE-1-180', 52000, 2600), ('CANDLE-2-400', 86000, 4400)
)
UPDATE product_variants v
SET price_cents = p.cents, updated_at = now()
FROM prices p
WHERE v.sku = p.sku AND v.price_cents = p.seeded;

WITH former (sku, seeded, cents) AS (VALUES
  ('CARAFE-1', 76000, 4200),
  ('THROW-1-NATURAL', 349000, 18900), ('THROW-2-TERRACOTTA', 349000, 18900), ('THROW-3-CHARCOAL', 349000, 18900)
)
UPDATE product_variants v
SET compare_at_cents = f.cents, updated_at = now()
FROM former f
WHERE v.sku = f.sku AND v.compare_at_cents = f.seeded;

UPDATE discounts SET amount_cents = 1500 WHERE code = 'ORION150' AND amount_cents = 15000;
UPDATE discounts SET min_subtotal_cents = 15000 WHERE code = 'ORION150' AND min_subtotal_cents = 150000;
UPDATE discounts SET amount_cents = 2000 WHERE code = 'FIRSTLIGHT' AND amount_cents = 20000;

-- Sample settings, each only while it is still the seeded one.
UPDATE settings SET
  shipping_cents = CASE shipping_cents WHEN 8990 THEN 899 ELSE shipping_cents END,
  free_shipping_from_cents =
    CASE free_shipping_from_cents WHEN 150000 THEN 15000 ELSE free_shipping_from_cents END,
  phone = CASE phone WHEN '+90 212 000 00 00' THEN '+1 202-555-0100' ELSE phone END,
  address = CASE address
    WHEN 'Örnek Mah. Örnek Sok. No: 1, Beyoğlu / İstanbul (örnek adres)'
    THEN '100 Example Street, Sample City (example address)' ELSE address END,
  bank_name = CASE bank_name WHEN 'Örnek Bank (example)' THEN 'Example Bank' ELSE bank_name END,
  bank_account_holder = CASE bank_account_holder
    WHEN 'UstaWork Orion (örnek hesap / example account)'
    THEN 'UstaWork Orion (example account)' ELSE bank_account_holder END,
  bank_iban = CASE bank_iban
    WHEN 'TR00 0000 0000 0000 0000 0000 00' THEN 'XX00 0000 0000 0000 0000 0000 00' ELSE bank_iban END,
  delivery_terms = CASE delivery_terms
    WHEN 'Sample terms: orders are handed to the carrier within 1-3 working days and usually arrive 1-3 working days later, anywhere in Türkiye. Delivery is ₺89.90, and free from ₺1,500.'
    THEN 'Sample terms: orders are handed to the carrier within 1-3 working days and usually arrive 1-3 working days later. Delivery is $8.99, and free from $150.'
    ELSE delivery_terms END,
  updated_at = now()
WHERE is_demo;
