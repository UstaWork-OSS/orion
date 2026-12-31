// The agreed storefront API. Types only.
// Money is always integer kuruş (1 TRY = 100). Listed prices include 20% VAT.
// Every error response has the body ApiError. Mutations must be same-origin.

export type Lang = 'en' | 'tr';
export type Localized = { en: string; tr: string };

export type ApiErrorCode =
  | 'invalid_input' // 400
  | 'forbidden_origin' // 403
  | 'not_found' // 404
  | 'cart_empty' // 409
  | 'cart_changed' // 409, with cart
  | 'out_of_stock' // 409, with cart
  | 'idempotency_conflict' // 409
  | 'discount_invalid' // 422
  | 'discount_expired' // 422
  | 'discount_used_up' // 422
  | 'discount_minimum' // 422
  | 'rate_limited' // 429
  | 'server_error'; // 500

export type ApiError = {
  error: {
    code: ApiErrorCode;
    /** Input field name to problem. */
    fields?: Record<string, 'required' | 'invalid' | 'too_long'>;
    /** The current cart, when it changed. */
    cart?: Cart;
  };
};

export type CategorySlug = 'kitchen' | 'textiles' | 'lighting' | 'decor';

/** The seeded demo products; images are resolved by slug and view. */
export type DemoProductSlug =
  | 'speckled-mug'
  | 'stoneware-dinner-plate'
  | 'serving-bowl'
  | 'olive-wood-board'
  | 'glass-carafe'
  | 'linen-tablecloth'
  | 'linen-napkin-set'
  | 'wool-throw'
  | 'linen-cushion-cover'
  | 'waffle-towel'
  | 'brass-table-lamp'
  | 'glass-pendant-light'
  | 'brass-candle-holder'
  | 'ceramic-vase'
  | 'round-wall-mirror'
  | 'scented-candle';

export type ImageView = 'main' | 'detail' | 'room';

export type ProductImage = {
  /** Product slug the picture belongs to. */
  slug: string;
  view: ImageView;
  alt: Localized;
};

// GET /api/store -> 200 Store
export type Store = {
  name: string;
  tagline: Localized;
  /** True while the sample catalogue and details are in use. */
  isDemo: boolean;
  phone: string;
  email: string;
  address: string;
  shippingKurus: number;
  freeShippingFromKurus: number;
  vatPercent: number;
  deliveryTerms: Localized;
  returnTerms: Localized;
  categories: Category[];
  collections: Collection[];
  /** Every colour a product on sale comes in, for the filter. Always sent by the API. */
  colors?: ColorOption[];
};

export type Category = { slug: CategorySlug; title: Localized; productCount: number };

export type Collection = {
  slug: string;
  title: Localized;
  description: Localized;
  /** Slug of the product whose room view represents the collection. */
  imageSlug: string;
  productCount: number;
};

export type StockStatus = 'in_stock' | 'low_stock' | 'sold_out';

export type ProductCard = {
  slug: string;
  title: Localized;
  category: CategorySlug;
  /** Lowest active variant price. */
  fromPriceKurus: number;
  /** Former price, only when higher than the present one. */
  compareAtKurus: number | null;
  hasPriceRange: boolean;
  stock: StockStatus;
  isNew: boolean;
  image: ProductImage;
  colors: ColorOption[];
};

export type ColorOption = { key: string; label: Localized; hex: string };
export type SizeOption = { key: string; label: Localized };

export type Variant = {
  id: string;
  sku: string;
  colorKey: string | null;
  sizeKey: string | null;
  priceKurus: number;
  compareAtKurus: number | null;
  stock: StockStatus;
  /** Units available now. */
  available: number;
};

export type ProductSort = 'featured' | 'newest' | 'price_asc' | 'price_desc';

// GET /api/products?q=&category=&collection=&color=&minKurus=&maxKurus=&inStock=true&sort=&page=
// -> 200 ProductList
export type ProductQuery = {
  q?: string;
  category?: CategorySlug;
  collection?: string;
  /** Key of a ColorOption. */
  color?: string;
  minKurus?: number;
  maxKurus?: number;
  inStock?: boolean;
  sort?: ProductSort;
  /** From 1. */
  page?: number;
};

export type ProductList = {
  items: ProductCard[];
  total: number;
  page: number;
  pageSize: number;
};

// GET /api/products/[slug] -> 200 ProductDetail | 404
export type ProductDetail = ProductCard & {
  description: Localized;
  materials: Localized;
  care: Localized;
  dimensions: Localized;
  images: ProductImage[];
  sizes: SizeOption[];
  variants: Variant[];
  related: ProductCard[];
};

// GET /api/cart -> 200 Cart (an empty cart when there is none)
export type Cart = {
  lines: CartLine[];
  itemCount: number;
  discount: AppliedDiscount | null;
  /** A code removed because it stopped being valid. */
  removedDiscountCode: string | null;
  totals: Totals;
  /** 0 when shipping is free. */
  untilFreeShippingKurus: number;
  freeShippingFromKurus: number;
  /** False when empty or a line cannot be supplied. */
  canCheckout: boolean;
};

export type CartLine = {
  variantId: string;
  productSlug: string;
  title: Localized;
  color: Localized | null;
  size: Localized | null;
  image: ProductImage;
  unitPriceKurus: number;
  quantity: number;
  lineTotalKurus: number;
  available: number;
  problem: 'sold_out' | 'insufficient_stock' | null;
};

export type AppliedDiscount = { code: string; amountKurus: number };

export type Totals = {
  subtotalKurus: number;
  discountKurus: number;
  shippingKurus: number;
  totalKurus: number;
  /** VAT already contained in totalKurus. */
  vatIncludedKurus: number;
};

// POST /api/cart/items -> 200 Cart | 400 | 404 | 409
// Adds to the quantity already in the cart.
export type AddCartItemRequest = { variantId: string; quantity: number };

// PATCH /api/cart/items/[variantId] -> 200 Cart | 400 | 404 | 409
// Sets the quantity, from 1 to 20.
export type UpdateCartItemRequest = { quantity: number };

// DELETE /api/cart/items/[variantId] -> 200 Cart

// PUT /api/cart/discount -> 200 Cart | 400 | 422 | 429
// Replaces any code already applied.
export type ApplyDiscountRequest = { code: string };

// DELETE /api/cart/discount -> 200 Cart

export type PaymentMethod = 'cash_on_delivery' | 'bank_transfer';
export type OrderStatus = 'pending' | 'paid' | 'packed' | 'shipped' | 'delivered' | 'cancelled';

// POST /api/orders -> 201 CreateOrderResponse (200 for a repeated key)
// | 400 | 409 | 422 | 429. Also sets the receipt cookie.
export type CreateOrderRequest = {
  /** UUID made once per checkout attempt and kept across retries. */
  idempotencyKey: string;
  /** The total the buyer saw; only compared, never used as a price. */
  expectedTotalKurus: number;
  lang: Lang;
  email: string;
  fullName: string;
  phone: string;
  addressLine: string;
  district: string;
  city: string;
  postalCode: string;
  note?: string;
  paymentMethod: PaymentMethod;
};

export type CreateOrderResponse = { code: string };

// GET /api/orders/[code] -> 200 OrderConfirmation | 404
// Needs the receipt cookie; without it the answer is 404.
export type OrderConfirmation = {
  code: string;
  status: OrderStatus;
  /** ISO 8601. */
  createdAt: string;
  email: string;
  fullName: string;
  phone: string;
  addressLine: string;
  district: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  /** Only for bank transfers. */
  bankTransfer: BankTransferDetails | null;
  lines: OrderLine[];
  discountCode: string | null;
  totals: Totals;
};

export type BankTransferDetails = {
  bankName: string;
  accountHolder: string;
  iban: string;
  /** What the buyer writes in the transfer's description: the order code. */
  reference: string;
  isExample: boolean;
};

export type OrderLine = {
  productSlug: string;
  title: Localized;
  color: Localized | null;
  size: Localized | null;
  image: ProductImage;
  unitPriceKurus: number;
  quantity: number;
  lineTotalKurus: number;
};

// POST /api/tracking -> 200 TrackingResult | 400 | 404 | 429
// The same 404 for an unknown code and for a wrong email.
export type TrackingRequest = { code: string; email: string };

export type TrackingResult = {
  code: string;
  status: OrderStatus;
  /** ISO 8601. */
  createdAt: string;
  paymentMethod: PaymentMethod;
  carrier: string | null;
  trackingNumber: string | null;
  /** Oldest first. */
  events: { status: OrderStatus; at: string }[];
  lines: OrderLine[];
  totals: Totals;
};
