import { getCart } from '@/lib/server/cart';
import { cartToken } from '@/lib/server/cartCookie';
import { json, route } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (request) => json(await getCart(cartToken(request))));
