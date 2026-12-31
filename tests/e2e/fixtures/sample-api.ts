import type { Page } from '@playwright/test';
import type { ApiError, Cart, CartLine, CategorySlug, ColorOption, ProductCard, ProductList, Store } from '../../../src/lib/contract';


function product(slug: string, title: string, category: CategorySlug, fromPriceCents: number): ProductCard {
  return {
    slug,
    title,
    category,
    fromPriceCents,
    compareAtCents: null,
    hasPriceRange: false,
    stock: 'in_stock',
    isNew: false,
    image: { slug, view: 'main', alt: title },
    colors: [],
  };
}

const MUG = product('speckled-mug', 'Speckled mug', 'kitchen', 2400);
const LAMP = product('brass-table-lamp', 'Brass table lamp', 'lighting', 18000);
const VASE = product('ceramic-vase', 'Ceramic vase', 'decor', 5400);
const FREE_FROM = 15000;
const SHIPPING = 900;

export const SAMPLE_CODE = 'ORION10';

const STORE: Store & { colors: ColorOption[] } = {
  name: 'UstaWork Orion',
  tagline: 'Sample',
  isDemo: true,
  phone: '+1 202 555 0147',
  email: 'hello@orion.example',
  address: '12 Market Street, Springfield',
  shippingCents: SHIPPING,
  freeShippingFromCents: FREE_FROM,
  vatPercent: 20,
  deliveryTerms: 'Sample delivery terms',
  returnTerms: 'Sample return terms',
  categories: [],
  collections: [],
  colors: [
    { key: 'sand', label: 'Sand', hex: '#D8C7A9' },
    { key: 'ink', label: 'Ink', hex: '#22303C' },
  ],
};

type Held = { variantId: string; product: ProductCard; quantity: number; available: number };

function toLine({ variantId, product: item, quantity, available }: Held): CartLine {
  return {
    variantId,
    productSlug: item.slug,
    title: item.title,
    color: null,
    size: null,
    image: item.image,
    unitPriceCents: item.fromPriceCents,
    quantity,
    lineTotalCents: item.fromPriceCents * quantity,
    available,
    problem: available === 0 ? 'sold_out' : quantity > available ? 'insufficient_stock' : null,
  };
}

function toCart(held: Held[], code: string | null): Cart {
  const lines = held.map(toLine);
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const discountCents = code ? subtotalCents / 10 : 0;
  const untilFreeShippingCents = Math.max(0, FREE_FROM - subtotalCents + discountCents);
  const shippingCents = lines.length > 0 && untilFreeShippingCents > 0 ? SHIPPING : 0;
  const totalCents = subtotalCents - discountCents + shippingCents;
  return {
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    discount: code ? { code, amountCents: discountCents } : null,
    removedDiscountCode: null,
    totals: { subtotalCents, discountCents, shippingCents, totalCents, vatIncludedCents: Math.round(totalCents / 6) },
    untilFreeShippingCents,
    freeShippingFromCents: FREE_FROM,
    canCheckout: lines.length > 0 && lines.every((line) => line.problem === null),
  };
}

/**
 * Answers the browser's API calls with sample data in the agreed format, so
 * the interface is tested the same way whatever the database holds. The bag
 * starts with a mug, four lamps of which two are left, and a sold-out vase.
 */
export async function useSampleApi(page: Page): Promise<void> {
  let code: string | null = null;
  let held: Held[] = [
    { variantId: 'mug', product: MUG, quantity: 1, available: 5 },
    { variantId: 'lamp', product: LAMP, quantity: 4, available: 2 },
    { variantId: 'vase', product: VASE, quantity: 1, available: 0 },
  ];
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const variantId = url.pathname.split('/')[4];
    if (url.pathname === '/api/store') return route.fulfill({ json: STORE });
    if (url.pathname === '/api/products') {
      const category = url.searchParams.get('category');
      const items = [MUG, LAMP, VASE].filter((item) => !category || item.category === category);
      const list: ProductList = { items, total: items.length, page: 1, pageSize: 12 };
      return route.fulfill({ json: list });
    }
    if (url.pathname === '/api/cart/discount') {
      const wanted = method === 'PUT' ? (request.postDataJSON() as { code: string }).code : null;
      if (wanted !== null && wanted !== SAMPLE_CODE) {
        const answer: ApiError = { error: { code: 'discount_invalid' } };
        return route.fulfill({ status: 422, json: answer });
      }
      code = wanted;
    } else if (variantId && method === 'DELETE') {
      held = held.filter((line) => line.variantId !== variantId);
    } else if (variantId && method === 'PATCH') {
      const { quantity } = request.postDataJSON() as { quantity: number };
      held = held.map((line) => (line.variantId === variantId ? { ...line, quantity } : line));
    }
    return route.fulfill({ json: toCart(held, code) });
  });
}
