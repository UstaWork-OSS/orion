import type { Page } from '@playwright/test';
import type { ApiError, Cart, CreateOrderRequest, OrderConfirmation, OrderLine, Totals, TrackingRequest, TrackingResult } from '../../../src/lib/contract';
import { useSampleApi as answerWithSamples } from './sample-api';

const SHIPPING = 900;

export const ORDER_CODE = 'ORN-24790';
export const BUYER_EMAIL = 'ada@example.com';

function toTotals(priceCents: number): Totals {
  const totalCents = priceCents + SHIPPING;
  return { subtotalCents: priceCents, discountCents: 0, shippingCents: SHIPPING, totalCents, vatIncludedCents: Math.round(totalCents / 6) };
}

function toLine(priceCents: number): OrderLine {
  return {
    productSlug: 'speckled-mug',
    title: 'Speckled mug',
    color: 'Sand',
    size: null,
    image: { slug: 'speckled-mug', view: 'main', alt: 'Speckled mug' },
    unitPriceCents: priceCents,
    quantity: 1,
    lineTotalCents: priceCents,
  };
}

/** A bag with one mug. */
export function mugCart(priceCents: number): Cart {
  return {
    lines: [{ ...toLine(priceCents), variantId: 'mug', available: 5, problem: null }],
    itemCount: 1,
    discount: null,
    removedDiscountCode: null,
    totals: toTotals(priceCents),
    untilFreeShippingCents: 15000 - priceCents,
    freeShippingFromCents: 15000,
    canCheckout: true,
  };
}

const EMPTY: Cart = {
  ...mugCart(0),
  lines: [],
  itemCount: 0,
  totals: { subtotalCents: 0, discountCents: 0, shippingCents: 0, totalCents: 0, vatIncludedCents: 0 },
  canCheckout: false,
};

const CREATED = '2026-01-05T09:00:00Z';

function toConfirmation(sent: CreateOrderRequest, priceCents: number): OrderConfirmation {
  const { email, fullName, phone, addressLine, city, region, postalCode, paymentMethod } = sent;
  const bank = { bankName: 'Sample Bank', accountHolder: 'UstaWork Orion', iban: 'XX00 0000 0000 0000 0000 00', reference: ORDER_CODE, isExample: true };
  return {
    code: ORDER_CODE,
    status: 'pending',
    createdAt: CREATED,
    email,
    fullName,
    phone,
    addressLine,
    city,
    region,
    postalCode,
    paymentMethod,
    bankTransfer: paymentMethod === 'bank_transfer' ? bank : null,
    lines: [toLine(priceCents)],
    discountCode: null,
    totals: toTotals(priceCents),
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
    lines: [toLine(2400)],
    totals: toTotals(2400),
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
  let price = 2400;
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
      price = cart.totals.subtotalCents;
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
