import { getProduct } from '@/lib/server/catalogue';
import { ApiFailure, json, route } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ slug: string }> };

export const GET = route<Context>(async (_request, { params }) => {
  const product = await getProduct((await params).slug);
  if (!product) throw new ApiFailure('not_found');
  return json(product);
});
