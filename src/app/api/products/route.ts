import { listProducts } from '@/lib/server/catalogue';
import { json, route } from '@/lib/server/http';
import { parseProductQuery } from '@/lib/server/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (request) =>
  json(await listProducts(parseProductQuery(new URL(request.url).searchParams))),
);
