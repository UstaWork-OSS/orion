-- The storefront: settings, catalogue, discounts, carts and orders.
-- Money is integer kuruş. Only new tables, so the previous version of the
-- application keeps working while this is applied.
SET LOCAL lock_timeout = '5s';

CREATE TABLE settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL,
  tagline_en text NOT NULL,
  tagline_tr text NOT NULL,
  is_demo boolean NOT NULL DEFAULT false,
  phone text NOT NULL,
  email text NOT NULL,
  address text NOT NULL,
  shipping_kurus integer NOT NULL CHECK (shipping_kurus >= 0),
  free_shipping_from_kurus integer NOT NULL CHECK (free_shipping_from_kurus >= 0),
  vat_percent integer NOT NULL DEFAULT 20 CHECK (vat_percent BETWEEN 0 AND 100),
  low_stock_threshold integer NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  delivery_terms_en text NOT NULL,
  delivery_terms_tr text NOT NULL,
  return_terms_en text NOT NULL,
  return_terms_tr text NOT NULL,
  bank_name text NOT NULL,
  bank_account_holder text NOT NULL,
  bank_iban text NOT NULL,
  bank_is_example boolean NOT NULL DEFAULT false,
  notify_email text,
  notify_new_orders boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_en text NOT NULL,
  title_tr text NOT NULL,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id uuid NOT NULL REFERENCES categories (id),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('active', 'draft')),
  title_en text NOT NULL,
  title_tr text NOT NULL,
  description_en text NOT NULL DEFAULT '',
  description_tr text NOT NULL DEFAULT '',
  materials_en text NOT NULL DEFAULT '',
  materials_tr text NOT NULL DEFAULT '',
  care_en text NOT NULL DEFAULT '',
  care_tr text NOT NULL DEFAULT '',
  dimensions_en text NOT NULL DEFAULT '',
  dimensions_tr text NOT NULL DEFAULT '',
  is_new boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  -- Searched text without Turkish letters or capitals. src/lib/server/search.ts
  -- folds what a person types in the same way.
  search_text text GENERATED ALWAYS AS (
    lower(translate(
      title_en || ' ' || title_tr || ' ' || description_en || ' ' || description_tr || ' ' ||
      materials_en || ' ' || materials_tr,
      'ÇĞİIÖŞÜçğıöşü', 'cgiiosucgiosu'))
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_category_idx ON products (category_id);
CREATE INDEX products_status_created_idx ON products (status, created_at DESC);

CREATE TABLE collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_en text NOT NULL,
  title_tr text NOT NULL,
  description_en text NOT NULL DEFAULT '',
  description_tr text NOT NULL DEFAULT '',
  image_product_id uuid REFERENCES products (id) ON DELETE SET NULL,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE collection_products (
  collection_id uuid NOT NULL REFERENCES collections (id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (collection_id, product_id)
);
CREATE INDEX collection_products_product_idx ON collection_products (product_id);

CREATE TABLE product_colors (
  product_id uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  key text NOT NULL,
  label_en text NOT NULL,
  label_tr text NOT NULL,
  hex text NOT NULL CHECK (hex ~ '^#[0-9a-f]{6}$'),
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, key)
);

CREATE TABLE product_sizes (
  product_id uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  key text NOT NULL,
  label_en text NOT NULL,
  label_tr text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, key)
);

CREATE TABLE product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  sku text NOT NULL UNIQUE,
  color_key text,
  size_key text,
  price_kurus integer NOT NULL CHECK (price_kurus > 0),
  compare_at_kurus integer CHECK (compare_at_kurus >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_active boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (product_id, color_key) REFERENCES product_colors (product_id, key),
  FOREIGN KEY (product_id, size_key) REFERENCES product_sizes (product_id, key),
  UNIQUE NULLS NOT DISTINCT (product_id, color_key, size_key)
);

CREATE TABLE product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  view text NOT NULL CHECK (view IN ('main', 'detail', 'room')),
  alt_en text NOT NULL,
  alt_tr text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  UNIQUE (product_id, view)
);

CREATE TABLE discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
  kind text NOT NULL CHECK (kind IN ('percent', 'fixed')),
  percent integer CHECK (percent BETWEEN 1 AND 100),
  amount_kurus integer CHECK (amount_kurus > 0),
  min_subtotal_kurus integer NOT NULL DEFAULT 0 CHECK (min_subtotal_kurus >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer CHECK (usage_limit > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'percent' AND percent IS NOT NULL AND amount_kurus IS NULL)
      OR (kind = 'fixed' AND amount_kurus IS NOT NULL AND percent IS NULL))
);

CREATE TABLE carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- SHA-256 of the random token in the buyer's cookie, never the token.
  token_hash text NOT NULL UNIQUE,
  discount_id uuid REFERENCES discounts (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX carts_updated_idx ON carts (updated_at);

CREATE TABLE cart_items (
  cart_id uuid NOT NULL REFERENCES carts (id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cart_id, variant_id)
);
CREATE INDEX cart_items_variant_idx ON cart_items (variant_id);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^ORN-[A-Z0-9]{8}$'),
  cart_id uuid REFERENCES carts (id) ON DELETE SET NULL,
  idempotency_key uuid NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled')),
  lang text NOT NULL CHECK (lang IN ('en', 'tr')),
  email text NOT NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  address_line text NOT NULL,
  district text NOT NULL,
  city text NOT NULL,
  postal_code text NOT NULL,
  note text,
  payment_method text NOT NULL CHECK (payment_method IN ('cash_on_delivery', 'bank_transfer')),
  discount_id uuid REFERENCES discounts (id) ON DELETE SET NULL,
  discount_code text,
  subtotal_kurus bigint NOT NULL CHECK (subtotal_kurus >= 0),
  discount_kurus bigint NOT NULL DEFAULT 0 CHECK (discount_kurus BETWEEN 0 AND subtotal_kurus),
  shipping_kurus bigint NOT NULL CHECK (shipping_kurus >= 0),
  total_kurus bigint NOT NULL,
  vat_included_kurus bigint NOT NULL CHECK (vat_included_kurus >= 0),
  carrier text,
  tracking_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (total_kurus = subtotal_kurus - discount_kurus + shipping_kurus)
);
CREATE INDEX orders_created_idx ON orders (created_at DESC);
CREATE INDEX orders_status_created_idx ON orders (status, created_at DESC);
CREATE INDEX orders_cart_idx ON orders (cart_id);

-- What was bought, as it was then: later catalogue changes do not touch it.
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  variant_id uuid REFERENCES product_variants (id) ON DELETE SET NULL,
  position integer NOT NULL,
  product_slug text NOT NULL,
  sku text NOT NULL,
  title_en text NOT NULL,
  title_tr text NOT NULL,
  color_en text,
  color_tr text,
  size_en text,
  size_tr text,
  image_alt_en text NOT NULL,
  image_alt_tr text NOT NULL,
  unit_price_kurus integer NOT NULL CHECK (unit_price_kurus >= 0),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  line_total_kurus bigint NOT NULL,
  UNIQUE (order_id, position),
  CHECK (line_total_kurus = unit_price_kurus::bigint * quantity)
);
CREATE INDEX order_items_variant_idx ON order_items (variant_id);

CREATE TABLE order_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  status text NOT NULL
    CHECK (status IN ('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled')),
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_events_order_idx ON order_events (order_id, at);

-- Attempts in the present window, by a keyed hash of who made them.
CREATE TABLE rate_limits (
  key text PRIMARY KEY,
  window_ends_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts >= 0)
);
CREATE INDEX rate_limits_window_idx ON rate_limits (window_ends_at);
