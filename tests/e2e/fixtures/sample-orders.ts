import type { Page } from '@playwright/test';
import type { ApiError, Cart, CreateOrderRequest, OrderConfirmation, OrderLine, Totals, TrackingRequest, TrackingResult } from '../../../src/lib/contract';
import { useSampleApi as answerWithSamples } from './sample-api';

const same = (text: string) => ({ en: text, tr: text });
const SHIPPING = 9900;

export const ORDER_CODE = 'ORN-24790';
export const BUYER_EMAIL = 'ada@example.com';

function toTotals(priceKurus: number): Totals {
  const totalKurus = priceKurus + SHIPPING;
  return { subtotalKurus: priceKurus, discountKurus: 0, shippingKurus: SHIPPING, totalKurus, vatIncludedKurus: Math.round(totalKurus / 6) };
}

function toLine(priceKurus: number): OrderLine {
  return {
    productSlug: 'speckled-mug',
    title: same('Speckled mug'),
    color: same('Sand'),
    size: null,
    image: { slug: 'speckled-mug', view: 'main', alt: same('Speckled mug') },
    unitPriceKurus: priceKurus,
    quantity: 1,
    lineTotalKurus: priceKurus,
  };
}

/** A bag with one mug. */
export function mugCart(priceKurus: number): Cart {
  return {
    lines: [{ ...toLine(priceKurus), variantId: 'mug', available: 5, problem: null }],
    itemCount: 1,
    discount: null,
    removedDiscountCode: null,
    totals: toTotals(priceKurus),
    untilFreeShippingKurus: 1000000 - priceKurus,
    freeShippingFromKurus: 1000000,
    canCheckout: true,
  };
}

const EMPTY: Cart = {
  ...mugCart(0),
  lines: [],
  itemCount: 0,
  totals: { subtotalKurus: 0, discountKurus: 0, shippingKurus: 0, totalKurus: 0, vatIncludedKurus: 0 },
  canCheckout: false,
};

const CREATED = '2026-01-05T09:00:00Z';

function toConfirmation(sent: CreateOrderRequest, priceKurus: number): OrderConfirmation {
  const { email, fullName, phone, addressLine, district, city, postalCode, paymentMethod } = sent;
  const bank = { bankName: 'Sample Bank', accountHolder: 'UstaWork Orion', iban: 'TR00 0000 0000 0000 0000 0000 00', reference: ORDER_CODE, isExample: true };
  return {
    code: ORDER_CODE,
    status: 'pending',
    createdAt: CREATED,
    email,
    fullName,
    phone,
    addressLine,
    district,
    city,
    postalCode,
    paymentMethod,
    bankTransfer: paymentMethod === 'bank_transfer' ? bank : null,
    lines: [toLine(priceKurus)],
    discountCode: null,
    totals: toTotals(priceKurus),
  };
}

/** The order the tracking page finds, as sent or as cancelled. */
export function trackedOrder(status: 'shipped' | 'cancelled'): TrackingResult {
  const shipped = status === 'shipped';
  return {
    code: ORDER_CODE,
    status,
    createdAt: CREATED,
    paymentMethod: 'bank_transfer',
    carrier: shipped ? 'Sample Cargo' : null,
    trackingNumber: shipped ? '1234567890' : null,
    events: [
      { status: 'pending', at: CREATED },
      { status: 'paid', at: '2026-01-06T09:00:00Z' },
      { status, at: '2026-01-07T09:00:00Z' },
    ],
    lines: [toLine(40000)],
    totals: toTotals(40000),
  };
}

type Options = {
  /** What the first attempts to order are refused with, in turn. */
  refusals?: { status: number; body: ApiError }[];
  tracked?: TrackingResult;
};

/**
 * Sample answers for the order screens, on top of useSampleApi. Gives back the
 * list of orders the browser has sent. An order empties the bag, and is shown
 * only once it was placed, as with the receipt cookie.
 */
export async function useSampleOrders(page: Page, { refusals = [], tracked = trackedOrder('shipped') }: Options = {}): Promise<CreateOrderRequest[]> {
  const sent: CreateOrderRequest[] = [];
  const refused: ApiError = { error: { code: 'not_found' } };
  let price = 40000;
  let cart = mugCart(price);
  let placed: OrderConfirmation | null = null;
  await answerWithSamples(page);
  await page.route('**/api/cart', (route) => route.fulfill({ json: cart }));
  await page.route('**/api/orders', (route) => {
    const order = route.request().postDataJSON() as CreateOrderRequest;
    const refusal = refusals[sent.length];
    sent.push(order);
    if (refusal) {
      cart = refusal.body.error.cart ?? cart;
      price = cart.totals.subtotalKurus;
      return route.fulfill({ status: refusal.status, json: refusal.body });
    }
    placed = toConfirmation(order, price);
    cart = EMPTY;
    return route.fulfill({ status: 201, json: { code: ORDER_CODE } });
  });
  await page.route('**/api/orders/*', (route) => (placed ? route.fulfill({ json: placed }) : route.fulfill({ status: 404, json: refused })));
  await page.route('**/api/tracking', (route) => {
    const asked = route.request().postDataJSON() as TrackingRequest;
    const known = asked.code === ORDER_CODE && asked.email === BUYER_EMAIL;
    return known ? route.fulfill({ json: tracked }) : route.fulfill({ status: 404, json: refused });
  });
  return sent;
}
