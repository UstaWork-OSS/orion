import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { copyFor, fill } from '../../src/lib/copy';
import { BUYER_EMAIL, mugCart, ORDER_CODE, trackedOrder, useSampleOrders } from './fixtures/sample-orders';

const en = copyFor('en');
const tr = copyFor('tr');

const field = (page: Page, name: string) => page.getByRole('main').getByRole('textbox', { name, exact: true });
const submitFor = (page: Page, amount: string) => page.getByRole('button', { name: fill(en.checkout.submit, { amount }) });

async function fillDetails(page: Page) {
  const { checkout } = en;
  await field(page, checkout.email).fill(BUYER_EMAIL);
  await field(page, checkout.phone).fill('+90 532 000 00 00');
  await field(page, checkout.fullName).fill('Ada Yılmaz');
  await field(page, checkout.addressLine).fill('Moda Cad. 112/4');
  await field(page, checkout.district).fill('Kadıköy');
  await field(page, checkout.city).fill('İstanbul');
  await field(page, checkout.postalCode).fill('34710');
  await page.getByRole('checkbox', { name: checkout.terms }).check();
}

async function track(page: Page, email: string) {
  await field(page, en.tracking.code).fill(ORDER_CODE.toLowerCase());
  await field(page, en.tracking.email).fill(email);
  await page.getByRole('button', { name: en.tracking.submit }).click();
}

async function expectSound(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(' ')).join(', ')}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
}

test('checkout marks what is missing and sends nothing', async ({ page }) => {
  const sent = await useSampleOrders(page);
  await page.goto('/checkout');
  await submitFor(page, '₺499').click();
  await expect(page.getByText(en.checkout.checkFields)).toBeVisible();
  await expect(page.getByText(en.checkout.termsRequired)).toBeVisible();
  const email = field(page, en.checkout.email);
  await expect(email).toBeFocused();
  await email.fill('ada@');
  await submitFor(page, '₺499').click();
  await expect(page.getByText(en.checkout.emailInvalid)).toBeVisible();
  expect(sent).toHaveLength(0);
});

test('a transfer order survives a changed bag and a lost answer with one key', async ({ page }) => {
  const sent = await useSampleOrders(page, {
    refusals: [
      { status: 409, body: { error: { code: 'cart_changed', cart: mugCart(45000) } } },
      { status: 500, body: { error: { code: 'server_error' } } },
    ],
  });
  await page.goto('/checkout');
  await fillDetails(page);
  await page.getByRole('radio', { name: en.checkout.bank }).check();
  await submitFor(page, '₺499').click();
  await expect(page.getByText(en.apiErrors.cart_changed)).toBeFocused();
  await submitFor(page, '₺549').click();
  await expect(page.getByText(en.apiErrors.server_error)).toBeVisible();
  await submitFor(page, '₺549').click();

  await expect(page).toHaveURL(`/order/${ORDER_CODE}`);
  await expect(page.getByRole('heading', { level: 1, name: en.confirmation.thanks })).toBeVisible();
  await expect(page.getByRole('region', { name: en.confirmation.transfer })).toContainText('TR00');
  await expect(page.getByText(en.confirmation.exampleBank)).toBeVisible();
  await expect(page.getByRole('region', { name: en.confirmation.items })).toContainText('₺549');
  expect(sent.map(({ expectedTotalKurus }) => expectedTotalKurus)).toEqual([49900, 54900, 54900]);
  expect(new Set(sent.map(({ idempotencyKey }) => idempotencyKey)).size).toBe(1);
  expect(sent[2]).toMatchObject({ email: BUYER_EMAIL, paymentMethod: 'bank_transfer', lang: 'en' });

  await page.getByRole('link', { name: en.confirmation.track }).click();
  await expect(field(page, en.tracking.code)).toHaveValue(ORDER_CODE);
});

test('an order opened elsewhere offers tracking instead', async ({ page }) => {
  await useSampleOrders(page);
  await page.goto(`/order/${ORDER_CODE}`);
  await expect(page.getByRole('heading', { level: 1, name: en.confirmation.refusedTitle })).toBeVisible();
  await expect(page.getByRole('link', { name: en.confirmation.refusedAction })).toHaveAttribute('href', `/tracking?code=${ORDER_CODE}`);
});

test('tracking answers a wrong email neutrally and shows a sent order', async ({ page }) => {
  await useSampleOrders(page);
  await page.goto('/tracking');
  await track(page, 'someone@example.com');
  await expect(page.getByText(en.tracking.notFound)).toBeVisible();
  await track(page, BUYER_EMAIL);
  await expect(page.getByRole('heading', { name: fill(en.tracking.order, { code: ORDER_CODE }) })).toBeFocused();
  await expect(page.locator('[aria-current="step"]')).toContainText(en.status.shipped);
  await expect(page.getByRole('region', { name: en.tracking.shipment })).toContainText('1234567890');
});

test('tracking shows a cancelled order without steps', async ({ page }) => {
  await useSampleOrders(page, { tracked: trackedOrder('cancelled') });
  await page.goto('/tracking');
  await track(page, BUYER_EMAIL);
  await expect(page.getByText(fill(en.tracking.cancelledOn, { date: '7 Jan 2026' }))).toBeVisible();
  await expect(page.locator('.steps')).toHaveCount(0);
});

test('the language changes without losing what was typed', async ({ page }) => {
  await useSampleOrders(page);
  await page.goto('/checkout');
  await field(page, en.checkout.city).fill('İzmir');
  await page.getByRole('button', { name: 'TR' }).click();
  await expect(page.getByRole('heading', { level: 1, name: tr.checkout.title })).toBeVisible();
  await expect(field(page, tr.checkout.city)).toHaveValue('İzmir');
});

for (const viewport of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
  test(`the order screens are accessible at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await useSampleOrders(page);
    await page.goto('/checkout');
    await submitFor(page, '₺499').click();
    await expect(page.getByText(en.checkout.checkFields)).toBeVisible();
    await expectSound(page);
    await fillDetails(page);
    await page.getByRole('radio', { name: en.checkout.bank }).check();
    await submitFor(page, '₺499').click();
    await expect(page.getByRole('heading', { level: 1, name: en.confirmation.thanks })).toBeVisible();
    await expectSound(page);
    await page.goto('/tracking');
    await expectSound(page);
    await track(page, BUYER_EMAIL);
    await expect(page.getByRole('region', { name: en.tracking.shipment })).toBeVisible();
    await expectSound(page);
  });
}
