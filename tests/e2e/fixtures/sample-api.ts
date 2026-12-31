import type { Page } from '@playwright/test';
import type { ApiError, Cart, CartLine, CategorySlug, ColorOption, ProductCard, ProductList, Store } from '../../../src/lib/contract';

const same = (text: string) => ({ en: text, tr: text });

function product(slug: string, title: string, category: CategorySlug, fromPriceKurus: number): ProductCard {
  return {
    slug,
    title: same(title),
    category,
    fromPriceKurus,
    compareAtKurus: null,
    hasPriceRange: false,
    stock: 'in_stock',
    isNew: false,
    image: { slug, view: 'main', alt: same(title) },
    colors: [],
  };
}

const MUG = product('speckled-mug', 'Speckled mug', 'kitchen', 40000);
const LAMP = product('brass-table-lamp', 'Brass table lamp', 'lighting', 300000);
const VASE = product('ceramic-vase', 'Ceramic vase', 'decor', 90000);
const FREE_FROM = 1000000;
const SHIPPING = 9900;

export const SAMPLE_CODE = 'ORION10';

const STORE: Store & { colors: ColorOption[] } = {
  name: 'UstaWork Orion',
  tagline: same('Sample'),
  isDemo: true,
  phone: '+90 212 555 01 47',
  email: 'hello@orion.example',
  address: 'Beyoğlu, İstanbul',
  shippingKurus: SHIPPING,
  freeShippingFromKurus: FREE_FROM,
  vatPercent: 20,
  deliveryTerms: same('Sample delivery terms'),
  returnTerms: same('Sample return terms'),
  categories: [],
  collections: [],
  colors: [
    { key: 'sand', label: same('Sand'), hex: '#D8C7A9' },
    { key: 'ink', label: same('Ink'), hex: '#22303C' },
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
    unitPriceKurus: item.fromPriceKurus,
    quantity,
    lineTotalKurus: item.fromPriceKurus * quantity,
    available,
    problem: available === 0 ? 'sold_out' : quantity > available ? 'insufficient_stock' : null,
  };
}

function toCart(held: Held[], code: string | null): Cart {
  const lines = held.map(toLine);
  const subtotalKurus = lines.reduce((sum, line) => sum + line.lineTotalKurus, 0);
  const discountKurus = code ? subtotalKurus / 10 : 0;
  const untilFreeShippingKurus = Math.max(0, FREE_FROM - subtotalKurus + discountKurus);
  const shippingKurus = lines.length > 0 && untilFreeShippingKurus > 0 ? SHIPPING : 0;
  const totalKurus = subtotalKurus - discountKurus + shippingKurus;
  return {
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    discount: code ? { code, amountKurus: discountKurus } : null,
    removedDiscountCode: null,
    totals: { subtotalKurus, discountKurus, shippingKurus, totalKurus, vatIncludedKurus: Math.round(totalKurus / 6) },
    untilFreeShippingKurus,
    freeShippingFromKurus: FREE_FROM,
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
