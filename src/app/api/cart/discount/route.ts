import { applyDiscount, removeDiscount } from '@/lib/server/cart';
import { cartResponse, cartToken } from '@/lib/server/cartCookie';
import { mutation, readJson } from '@/lib/server/http';
import { limitClient, type RateLimit } from '@/lib/server/rateLimit';
import { parseDiscountCode } from '@/lib/server/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Enough for typing mistakes, too few for guessing codes.
const CODE_ATTEMPTS: RateLimit = { name: 'discount', max: 20, windowSeconds: 15 * 60 };

export const PUT = mutation(async (request) => {
  const { code } = parseDiscountCode(await readJson(request));
  await limitClient(CODE_ATTEMPTS, request);
  const token = cartToken(request);
  return cartResponse(await applyDiscount(token, code), token);
});

export const DELETE = mutation(async (request) => {
  const token = cartToken(request);
  return cartResponse(await removeDiscount(token), token);
});
