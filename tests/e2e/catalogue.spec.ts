import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { ProductCard, ProductDetail, ProductList, Variant } from '../../src/lib/contract';
import { copy as en, fill } from '../../src/lib/copy';
import { useSampleApi } from './fixtures/sample-api';

const { productPage: words, shop } = en;

const CARD: ProductCard = {
  slug: 'speckled-mug',
  title: 'Speckled mug',
  category: 'kitchen',
  fromPriceCents: 2400,
  compareAtCents: null,
  hasPriceRange: false,
  stock: 'in_stock',
  isNew: true,
  image: { slug: 'speckled-mug', view: 'main', alt: 'A mug' },
  colors: [
    { key: 'sand', label: 'Sand', hex: '#D8C7A9' },
    { key: 'ink', label: 'Ink', hex: '#22303C' },
  ],
};

const variant = (colorKey: string, sizeKey: string, available: number): Variant => ({
  id: `${colorKey}-${sizeKey}`,
  sku: `MUG-${colorKey}-${sizeKey}`,
  colorKey,
  sizeKey,
  priceCents: 2400,
  compareAtCents: null,
  stock: available === 0 ? 'sold_out' : available < 5 ? 'low_stock' : 'in_stock',
  available,
});

const detail = (sandSmall: number): ProductDetail => ({
  ...CARD,
  description: 'A sample mug.',
  materials: 'Stoneware',
  care: 'Dishwasher safe',
  dimensions: '9 cm',
  images: (['main', 'detail', 'room'] as const).map((view) => ({ slug: CARD.slug, view, alt: `Mug, ${view}` })),
  sizes: [{ key: 's', label: 'Small' }, { key: 'l', label: 'Large' }],
  variants: [variant('sand', 's', sandSmall), variant('sand', 'l', 0), variant('ink', 'l', 3)],
  related: [{ ...CARD, slug: 'serving-bowl', title: 'Serving bowl' }],
});

/** Sample products over the sample API; the stock given back can be changed. */
async function sampleCatalogue(page: Page) {
  const stock = { sandSmall: 8 };
  await page.route(/\/api\/products/, (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (pathname !== '/api/products') return route.fulfill({ json: detail(stock.sandSmall) });
    const total = searchParams.get('q') === 'nothing' ? 0 : searchParams.has('inStock') || searchParams.get('color') === 'sand' ? 1 : 14;
    const list: ProductList = { items: total === 0 ? [] : [CARD], total, page: Number(searchParams.get('page') ?? 1), pageSize: 12 };
    return route.fulfill({ json: list });
  });
  return stock;
}

test.beforeEach(async ({ page }) => {
  await useSampleApi(page);
});

test('the shop keeps its filters in the address', async ({ page }) => {
  await sampleCatalogue(page);
  await page.goto('/shop');
  await expect(page.getByText(fill(shop.many, { count: 14 }), { exact: true })).toBeVisible();
  await page.getByRole('link', { name: shop.next }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole('switch', { name: shop.inStock }).click();
  await expect(page).toHaveURL(/\/shop\?stock=in$/);
  await expect(page.getByText(shop.one, { exact: true })).toBeVisible();
  await page.getByLabel(shop.minimum).fill('500');
  await page.getByLabel(shop.maximum).fill('100');
  await page.keyboard.press('Enter');
  await expect(page.getByText(shop.priceOrder)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('switch', { name: shop.inStock })).toBeChecked();
  await page.getByRole('button', { name: shop.clear }).click();
  await expect(page).toHaveURL(/\/shop$/);
});

test('a price typed in whole dollars reaches the API in cents', async ({ page }) => {
  await sampleCatalogue(page);
  await page.goto('/shop');
  await page.getByLabel(shop.minimum).fill('20');
  await page.getByLabel(shop.maximum).fill('1,250');
  const asked = page.waitForRequest((request) => request.url().includes('maxCents'));
  await page.keyboard.press('Enter');
  const { searchParams } = new URL((await asked).url());
  expect([searchParams.get('minCents'), searchParams.get('maxCents')]).toEqual(['2000', '125000']);
  const name = fill(shop.priceBetween, { min: '$20', max: '$1,250' });
  await expect(page.getByRole('button', { name: fill(shop.removeFilter, { name }) })).toBeVisible();
});

test('the products can be narrowed to one colour', async ({ page }) => {
  await sampleCatalogue(page);
  await page.goto('/shop');
  const sand = page.getByRole('group', { name: shop.colour }).getByRole('button', { name: 'Sand' });
  await sand.click();
  await expect(page).toHaveURL(/\/shop\?color=sand$/);
  await expect(sand).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(shop.one, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: fill(shop.removeFilter, { name: 'Sand' }) }).click();
  await expect(page).toHaveURL(/\/shop$/);
});

test('a search without results says so', async ({ page }) => {
  await sampleCatalogue(page);
  await page.goto('/shop/kitchen?q=nothing');
  await expect(page.getByRole('heading', { name: shop.emptyTitle })).toBeVisible();
});

test('a product is chosen and added, and its stock stays current', async ({ page }) => {
  const stock = await sampleCatalogue(page);
  await page.goto('/product/speckled-mug');
  await expect(page.getByRole('button', { name: 'Large' })).toBeDisabled();
  await page.getByRole('button', { name: fill(words.showPhoto, { number: 2, alt: 'Mug, detail' }) }).click();
  await expect(page.getByRole('main').getByRole('img', { name: 'Mug, detail' }).first()).toBeVisible();
  stock.sandSmall = 2;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByText(fill(en.bag.onlyLeft, { count: 2 }), { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ink' }).click();
  await expect(page.getByRole('button', { name: 'Large' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('main').getByRole('button', { name: en.bag.more }).click();
  const sent = page.waitForRequest((request) => request.method() === 'POST');
  await page.getByRole('button', { name: words.add }).click();
  expect((await sent).postDataJSON()).toEqual({ variantId: 'ink-l', quantity: 2 });
  await expect(page.getByRole('dialog', { name: en.bag.title })).toBeVisible();
});

test('unknown categories and products are not found', async ({ page }) => {
  for (const path of ['/shop/garden', '/product/Not_A_Slug']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: en.notFound.title })).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  }
});

for (const viewport of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
  for (const path of ['/shop', '/shop/kitchen', '/product/speckled-mug']) {
    test(`${path} is accessible at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await sampleCatalogue(page);
      await page.goto(path);
      await expect(page.getByRole('article').first()).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  }
}
