/**
 * The values the application needs, read when they are first used. A missing
 * one stops that use with an error naming it, never with its value.
 */
type Env = Record<string, string | undefined>;

export function requireEnv(name: string, env: Env = process.env): string {
  const value = env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment value: ${name}`);
  }
  return value;
}

/**
 * How many reverse proxies in front of the application are trusted to say who
 * the visitor is. Without a valid value none is, so forwarded addresses are
 * ignored.
 */
export function trustedProxyHops(env: Env = process.env): number {
  const value = env.TRUSTED_PROXY_HOPS?.trim() ?? '';
  return /^\d$/.test(value) ? Number(value) : 0;
}

/** The application's public address (APP_URL), as a URL. */
export function appUrl(env: Env = process.env): URL {
  const value = requireEnv('APP_URL', env);
  try {
    return new URL(value);
  } catch {
    throw new Error('APP_URL is not an absolute URL');
  }
}
