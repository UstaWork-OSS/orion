import type {
  Category,
  CategorySlug,
  Collection,
  ColorOption,
  Localized,
  ProductCard,
  ProductDetail,
  ProductImage,
  ProductList,
  ProductQuery,
  ProductSort,
  SizeOption,
  Store,
} from '@/lib/contract';
import { db } from '@/lib/db';
import { stockStatus } from './pricing';
import { searchPatterns } from './search';
import { readShopRules } from './settings';
import { isSlug } from './validation';

// What a visitor may see of the catalogue. Every query starts from
// PUBLIC_PRODUCTS, so a draft, or a product with nothing for sale, can never
// be reached.

export const PAGE_SIZE = 12;
const RELATED_LIMIT = 4;

const PUBLIC_PRODUCTS = `
  products p
  JOIN categories c ON c.id = p.category_id
  JOIN LATERAL (
    SELECT min(v.price_kurus) AS from_price, max(v.price_kurus) AS to_price, sum(v.stock)::integer AS units,
           (array_agg(v.compare_at_kurus ORDER BY v.price_kurus, v.position))[1] AS compare_at
    FROM product_variants v WHERE v.product_id = p.id AND v.is_active
  ) s ON p.status = 'active' AND s.from_price IS NOT NULL`;

const CARD_COLUMNS = `
  p.slug, p.title_en, p.title_tr, c.slug AS category, p.is_new, s.from_price, s.to_price, s.units, s.compare_at,
  (SELECT jsonb_build_object('en', i.alt_en, 'tr', i.alt_tr)
   FROM product_images i WHERE i.product_id = p.id AND i.view = 'main') AS alt,
  (SELECT coalesce(jsonb_agg(jsonb_build_object(
            'key', k.key, 'label', jsonb_build_object('en', k.label_en, 'tr', k.label_tr), 'hex', k.hex)
            ORDER BY k.position, k.key), '[]')
   FROM product_colors k
   WHERE k.product_id = p.id AND EXISTS (
     SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.color_key = k.key AND v.is_active)) AS colors`;

type CardRow = {
  slug: string;
  title_en: string;
  title_tr: string;
  category: CategorySlug;
  is_new: boolean;
  from_price: number;
  to_price: number;
  units: number;
  compare_at: number | null;
  alt: Localized | null;
  colors: ColorOption[];
};

/** A former price is only shown when it was higher than the present one. */
function formerPrice(compareAt: number | null, price: number): number | null {
  return compareAt !== null && compareAt > price ? compareAt : null;
}

function toCard(row: CardRow, lowStockThreshold: number): ProductCard {
  const title = { en: row.title_en, tr: row.title_tr };
  return {
    slug: row.slug,
    title,
    category: row.category,
    fromPriceKurus: row.from_price,
    compareAtKurus: formerPrice(row.compare_at, row.from_price),
    hasPriceRange: row.to_price > row.from_price,
    stock: stockStatus(row.units, lowStockThreshold),
    isNew: row.is_new,
    image: { slug: row.slug, view: 'main', alt: row.alt ?? title },
    colors: row.colors,
  };
}

async function readCollections(): Promise<Collection[]> {
  // The picture is of a product visitors can open; without one to show the
  // collection is left out.
  const { rows } = await db().query<Collection>(
    `SELECT k.slug, jsonb_build_object('en', k.title_en, 'tr', k.title_tr) AS title,
            jsonb_build_object('en', k.description_en, 'tr', k.description_tr) AS description,
            (array_agg(p.slug ORDER BY (p.id = k.image_product_id) DESC NULLS LAST, cp.position, p.slug))[1]
              AS "imageSlug",
            count(*)::integer AS "productCount"
     FROM collections k
     JOIN collection_products cp ON cp.collection_id = k.id
     JOIN (${PUBLIC_PRODUCTS}) ON p.id = cp.product_id
     GROUP BY k.id
     ORDER BY k.position, k.slug`,
  );
  return rows;
}

async function readCategories(): Promise<Category[]> {
  const { rows } = await db().query<Category>(
    `SELECT g.slug, jsonb_build_object('en', g.title_en, 'tr', g.title_tr) AS title,
            (SELECT count(*)::integer FROM ${PUBLIC_PRODUCTS} WHERE p.category_id = g.id) AS "productCount"
     FROM categories g
     ORDER BY g.position, g.slug`,
  );
  return rows;
}

async function readColors(): Promise<ColorOption[]> {
  // Products share a colour by its key; the first product's wording stands for it.
  const { rows } = await db().query<ColorOption>(
    `SELECT DISTINCT ON (k.key) k.key, jsonb_build_object('en', k.label_en, 'tr', k.label_tr) AS label, k.hex
     FROM product_colors k
     JOIN (${PUBLIC_PRODUCTS}) ON p.id = k.product_id
     WHERE EXISTS (
       SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.color_key = k.key AND v.is_active)
     ORDER BY k.key, p.position, p.id`,
  );
  return rows;
}

export async function getStore(): Promise<Store> {
  const [settings, categories, collections, colors] = await Promise.all([
    db().query<Omit<Store, 'categories' | 'collections' | 'colors'>>(
      `SELECT store_name AS name, jsonb_build_object('en', tagline_en, 'tr', tagline_tr) AS tagline,
              is_demo AS "isDemo", phone, email, address,
              shipping_kurus AS "shippingKurus", free_shipping_from_kurus AS "freeShippingFromKurus",
              vat_percent AS "vatPercent",
              jsonb_build_object('en', delivery_terms_en, 'tr', delivery_terms_tr) AS "deliveryTerms",
              jsonb_build_object('en', return_terms_en, 'tr', return_terms_tr) AS "returnTerms"
       FROM settings`,
    ),
    readCategories(),
    readCollections(),
    readColors(),
  ]);
  if (!settings.rows[0]) throw new Error('The shop has no settings');
  return { ...settings.rows[0], categories, collections, colors };
}

// The only orders a list can have. Inside a collection, "featured" is the
// collection's own order.
const ORDER_BY: Record<ProductSort, string> = {
  featured: 'm.position, p.is_featured DESC, p.position, p.id',
  newest: 'p.created_at DESC, p.id',
  price_asc: 's.from_price, p.position, p.id',
  price_desc: 's.from_price DESC, p.position, p.id',
};

// Price, availability and colour have to hold for one and the same variant.
const MATCHES = `
  LEFT JOIN LATERAL (
    SELECT cp.position FROM collection_products cp JOIN collections k ON k.id = cp.collection_id
    WHERE k.slug = $3 AND cp.product_id = p.id
  ) m ON true
  WHERE p.search_text LIKE ALL ($1::text[])
    AND ($2::text IS NULL OR c.slug = $2)
    AND ($3::text IS NULL OR m.position IS NOT NULL)
    AND EXISTS (
      SELECT 1 FROM product_variants v
      WHERE v.product_id = p.id AND v.is_active
        AND ($4::integer IS NULL OR v.price_kurus >= $4)
        AND ($5::integer IS NULL OR v.price_kurus <= $5)
        AND (NOT $6::boolean OR v.stock > 0)
        AND ($7::text IS NULL OR v.color_key = $7))`;

export async function listProducts(query: ProductQuery): Promise<ProductList> {
  const page = Math.max(1, Math.trunc(query.page ?? 1));
  const orderBy = ORDER_BY[query.sort ?? 'featured'] ?? ORDER_BY.featured;
  const filters = [
    searchPatterns(query.q ?? ''),
    query.category ?? null,
    query.collection ?? null,
    query.minKurus ?? null,
    query.maxKurus ?? null,
    query.inStock ?? false,
    query.color ?? null,
  ];
  const [rules, counted, found] = await Promise.all([
    readShopRules(db()),
    db().query<{ total: number }>(`SELECT count(*)::integer AS total FROM ${PUBLIC_PRODUCTS} ${MATCHES}`, filters),
    db().query<CardRow>(
      `SELECT ${CARD_COLUMNS} FROM ${PUBLIC_PRODUCTS} ${MATCHES} ORDER BY ${orderBy} LIMIT $8 OFFSET $9::bigint`,
      [...filters, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    ),
  ]);
  return {
    items: found.rows.map((row) => toCard(row, rules.lowStockThreshold)),
    total: counted.rows[0].total,
    page,
    pageSize: PAGE_SIZE,
  };
}

type DetailRow = CardRow & {
  id: string;
  description: Localized;
  materials: Localized;
  care: Localized;
  dimensions: Localized;
  images: Omit<ProductImage, 'slug'>[];
  sizes: SizeOption[];
};

type VariantRow = {
  id: string;
  sku: string;
  color_key: string | null;
  size_key: string | null;
  price_kurus: number;
  compare_at_kurus: number | null;
  stock: number;
};

/** One product with everything its page shows; null when nobody may see it. */
export async function getProduct(slug: string): Promise<ProductDetail | null> {
  if (!isSlug(slug)) return null;
  const { rows } = await db().query<DetailRow>(
    `SELECT ${CARD_COLUMNS}, p.id,
       jsonb_build_object('en', p.description_en, 'tr', p.description_tr) AS description,
       jsonb_build_object('en', p.materials_en, 'tr', p.materials_tr) AS materials,
       jsonb_build_object('en', p.care_en, 'tr', p.care_tr) AS care,
       jsonb_build_object('en', p.dimensions_en, 'tr', p.dimensions_tr) AS dimensions,
       (SELECT coalesce(jsonb_agg(jsonb_build_object(
                 'view', i.view, 'alt', jsonb_build_object('en', i.alt_en, 'tr', i.alt_tr))
                 ORDER BY i.position, i.view), '[]')
        FROM product_images i WHERE i.product_id = p.id) AS images,
       (SELECT coalesce(jsonb_agg(jsonb_build_object(
                 'key', z.key, 'label', jsonb_build_object('en', z.label_en, 'tr', z.label_tr))
                 ORDER BY z.position, z.key), '[]')
        FROM product_sizes z
        WHERE z.product_id = p.id AND EXISTS (
          SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.size_key = z.key AND v.is_active)) AS sizes
     FROM ${PUBLIC_PRODUCTS} WHERE p.slug = $1`,
    [slug],
  );
  const row = rows[0];
  if (!row) return null;

  const [rules, variants, related] = await Promise.all([
    readShopRules(db()),
    db().query<VariantRow>(
      `SELECT id, sku, color_key, size_key, price_kurus, compare_at_kurus, stock
       FROM product_variants WHERE product_id = $1 AND is_active ORDER BY position, sku`,
      [row.id],
    ),
    db().query<CardRow>(
      `SELECT ${CARD_COLUMNS} FROM ${PUBLIC_PRODUCTS}
       WHERE p.id <> $1
       ORDER BY (c.slug = $2) DESC, (s.units > 0) DESC, p.position, p.id LIMIT $3`,
      [row.id, row.category, RELATED_LIMIT],
    ),
  ]);
  const card = toCard(row, rules.lowStockThreshold);
  return {
    ...card,
    description: row.description,
    materials: row.materials,
    care: row.care,
    dimensions: row.dimensions,
    images: row.images.length > 0 ? row.images.map((image) => ({ slug: row.slug, ...image })) : [card.image],
    sizes: row.sizes,
    variants: variants.rows.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      colorKey: variant.color_key,
      sizeKey: variant.size_key,
      priceKurus: variant.price_kurus,
      compareAtKurus: formerPrice(variant.compare_at_kurus, variant.price_kurus),
      stock: stockStatus(variant.stock, rules.lowStockThreshold),
      available: variant.stock,
    })),
    related: related.rows.map((other) => toCard(other, rules.lowStockThreshold)),
  };
}
