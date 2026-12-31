import { ApiFailure, json, mutation, readJson } from '@/lib/server/http';
import { trackOrder } from '@/lib/server/orders';
import { limitClient, limitSubject, type RateLimit } from '@/lib/server/rateLimit';
import { parseTracking } from '@/lib/server/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BY_CLIENT: RateLimit = { name: 'tracking', max: 20, windowSeconds: 15 * 60 };
// Counted whether or not the code exists, so the limit gives nothing away.
const BY_CODE: RateLimit = { name: 'tracking-code', max: 30, windowSeconds: 15 * 60 };

export const POST = mutation(async (request) => {
  const asked = parseTracking(await readJson(request));
  await limitClient(BY_CLIENT, request);
  await limitSubject(BY_CODE, asked.code);
  const result = await trackOrder(asked);
  if (!result) throw new ApiFailure('not_found');
  return json(result);
});
