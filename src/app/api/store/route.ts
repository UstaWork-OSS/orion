import { getStore } from '@/lib/server/catalogue';
import { json, route } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async () => json(await getStore()));
