import { removeItem, setQuantity } from '@/lib/server/cart';
import { cartResponse, cartToken } from '@/lib/server/cartCookie';
import { mutation, readJson } from '@/lib/server/http';
import { parseUpdateItem } from '@/lib/server/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ variantId: string }> };

export const PATCH = mutation<Context>(async (request, { params }) => {
  const { quantity } = parseUpdateItem(await readJson(request));
  const token = cartToken(request);
  return cartResponse(await setQuantity(token, (await params).variantId, quantity), token);
});

export const DELETE = mutation<Context>(async (request, { params }) => {
  const token = cartToken(request);
  return cartResponse(await removeItem(token, (await params).variantId), token);
});
