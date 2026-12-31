import type { CreateOrderResponse } from '@/lib/contract';
import { cartToken } from '@/lib/server/cartCookie';
import { json, mutation, readJson } from '@/lib/server/http';
import { createOrder } from '@/lib/server/orders';
import { limitClient, type RateLimit } from '@/lib/server/rateLimit';
import { receiptCookie } from '@/lib/server/receipt';
import { parseCreateOrder } from '@/lib/server/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ORDER_ATTEMPTS: RateLimit = { name: 'order', max: 20, windowSeconds: 15 * 60 };

export const POST = mutation(async (request) => {
  const order = parseCreateOrder(await readJson(request));
  await limitClient(ORDER_ATTEMPTS, request);
  const { code, created } = await createOrder(cartToken(request), order);
  const body: CreateOrderResponse = { code };
  return json(body, created ? 201 : 200, [receiptCookie(request, code)]);
});
