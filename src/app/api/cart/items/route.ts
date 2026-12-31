import { addItem } from '@/lib/server/cart';
import { cartResponse, cartToken } from '@/lib/server/cartCookie';
import { mutation, readJson } from '@/lib/server/http';
import { parseAddItem } from '@/lib/server/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = mutation(async (request) => {
  const { variantId, quantity } = parseAddItem(await readJson(request));
  const { cart, token } = await addItem(cartToken(request), variantId, quantity);
  return cartResponse(cart, token);
});
