import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { copyFor, fill } from '../../src/lib/copy';
import { SAMPLE_CODE, useSampleApi } from './fixtures/sample-api';

const en = copyFor('en');
const tr = copyFor('tr');

async function openBag(page: Page) {
  const opener = page.getByRole('banner').getByRole('button', { name: en.bag.open });
  await opener.click();
  const bag = page.getByRole('dialog', { name: en.bag.title });
  await expect(bag.getByRole('listitem')).toHaveCount(3);
  return { opener, bag };
}

test.beforeEach(async ({ page }) => {
  await useSampleApi(page);
  await page.goto('/');
});

test('best sellers can be narrowed to one category', async ({ page }) => {
  const cards = page.getByRole('main').getByRole('article');
  await expect(cards).toHaveCount(3);
  await page.getByRole('group', { name: en.home.filterBest }).getByRole('button', { name: en.categories.lighting }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Brass table lamp');
});

test('every room and best seller shows its picture', async ({ page }) => {
  const main = page.getByRole('main');
  await expect(main.getByRole('article')).toHaveCount(3);
  // The tray twice, the four rooms and the three products.
  const pictures = main.locator('img');
  await expect(pictures).toHaveCount(9);
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  }
});

test('the language changes in place and is kept', async ({ page }) => {
  await page.getByRole('button', { name: 'TR' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page).toHaveTitle(tr.product.title);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(tr.home.titleStart);
});

test('the bag settles stock problems and then allows checkout', async ({ page }) => {
  const { bag } = await openBag(page);
  await expect(bag.getByRole('button', { name: en.bag.checkout })).toBeDisabled();
  await expect(bag.getByText(en.bag.soldOut)).toBeVisible();
  await bag.getByRole('button', { name: fill(en.bag.reduceTo, { count: 2 }) }).click();
  await bag.getByRole('button', { name: fill(en.bag.removeItem, { title: 'Ceramic vase' }) }).click();
  await expect(bag.getByRole('listitem')).toHaveCount(2);
  await expect(bag.getByRole('heading', { name: en.bag.title })).toBeFocused();
  await expect(bag.getByRole('link', { name: en.bag.checkout })).toHaveAttribute('href', '/checkout');
});

test('the bag takes one code and shows the totals it was given', async ({ page }) => {
  const { bag } = await openBag(page);
  await bag.getByLabel(en.discount.label).fill('NOPE');
  await bag.getByRole('button', { name: en.discount.apply }).click();
  await expect(bag.getByText(en.apiErrors.discount_invalid)).toBeVisible();
  await bag.getByLabel(en.discount.label).fill(SAMPLE_CODE);
  await bag.getByRole('button', { name: en.discount.apply }).click();
  await expect(bag.getByText(fill(en.totals.discountCode, { code: SAMPLE_CODE }))).toBeVisible();
  await expect(bag.getByText('₺11,970')).toBeVisible();
  await expect(bag.getByLabel(en.discount.label)).toHaveCount(0);
});

test('the bag closes on Escape and gives the focus back', async ({ page }) => {
  const { bag, opener } = await openBag(page);
  await page.keyboard.press('Escape');
  await expect(bag).toBeHidden();
  await expect(opener).toBeFocused();
});

for (const viewport of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
  test(`the home page and the open bag are accessible at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await expect(page.getByRole('main').getByRole('article')).toHaveCount(3);
    expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await openBag(page);
    expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([]);
  });
}
