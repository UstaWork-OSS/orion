import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { db } from '@/lib/db';
import { trustedProxyHops } from '@/lib/env';
import { appKey } from '@/lib/secret';
import { ApiFailure } from './http';

// Attempts are counted in the database, so every process shares the count.
// Who made them is kept as a keyed hash only.

export type RateLimit = { name: string; max: number; windowSeconds: number };

/** Visitors whose address is unknown share one count, this much larger. */
const SHARED_FACTOR = 5;

/** One subscriber usually holds a whole IPv6 /64, so it counts as one. */
function network(address: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return mapped[1];
  if (isIP(address) === 4) return address;
  const [head, tail] = address.toLowerCase().split('::');
  const groups = head ? head.split(':') : [];
  const last = tail ? tail.split(':') : [];
  if (tail !== undefined) while (groups.length + last.length < 8) groups.push('0');
  const all = [...groups, ...last].map((group) => group.replace(/^0+(?=.)/, ''));
  return `${all.slice(0, 4).join(':')}::/64`;
}

/**
 * The visitor's address as the outermost trusted proxy saw it. Entries further
 * left were sent by the visitor and prove nothing; without a trusted proxy
 * the header is not read at all.
 */
export function clientAddress(headers: Headers, hops: number = trustedProxyHops()): string | null {
  if (hops <= 0) return null;
  const entries = (headers.get('x-forwarded-for') ?? '').split(',').map((entry) => entry.trim());
  const address = entries[entries.length - hops] ?? '';
  return isIP(address) ? network(address) : null;
}

/** Counts one attempt by a subject and refuses it over the limit. */
export async function limitSubject(limit: RateLimit, subject: string): Promise<void> {
  const key = createHmac('sha256', appKey('rate-limit')).update(`${limit.name}\n${subject}`).digest('hex');
  const { rows } = await db().query<{ attempts: number; retry_after: number }>(
    `INSERT INTO rate_limits AS r (key, window_ends_at, attempts)
     VALUES ($1, now() + make_interval(secs => $2), 1)
     ON CONFLICT (key) DO UPDATE SET
       attempts = CASE WHEN r.window_ends_at <= now() THEN 1 ELSE least(r.attempts + 1, 1000000) END,
       window_ends_at = CASE WHEN r.window_ends_at <= now() THEN excluded.window_ends_at ELSE r.window_ends_at END
     RETURNING attempts, greatest(1, ceil(extract(epoch FROM window_ends_at - now())))::integer AS retry_after`,
    [key, limit.windowSeconds],
  );
  const { attempts, retry_after: retryAfterSeconds } = rows[0];
  if (attempts > limit.max) throw new ApiFailure('rate_limited', { retryAfterSeconds });
  if (attempts === 1) await forgetEndedWindows();
}

/** Counts one attempt by whoever sent the request. */
export async function limitClient(limit: RateLimit, request: Request): Promise<void> {
  const address = clientAddress(request.headers);
  if (address) await limitSubject(limit, `address ${address}`);
  else await limitSubject({ ...limit, max: limit.max * SHARED_FACTOR }, 'unknown address');
}

async function forgetEndedWindows(): Promise<void> {
  await db().query(
    `DELETE FROM rate_limits WHERE key IN (
       SELECT key FROM rate_limits WHERE window_ends_at < now()
       ORDER BY window_ends_at LIMIT 100 FOR UPDATE SKIP LOCKED)`,
  );
}
