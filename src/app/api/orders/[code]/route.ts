import { ApiFailure, json, route } from '@/lib/server/http';
import { getOrderConfirmation } from '@/lib/server/orders';
import { holdsReceipt } from '@/lib/server/receipt';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ code: string }> };

export const GET = route<Context>(async (request, { params }) => {
  const { code } = await params;
  const order = holdsReceipt(request, code) ? await getOrderConfirmation(code) : null;
  if (!order) throw new ApiFailure('not_found');
  return json(order);
});
