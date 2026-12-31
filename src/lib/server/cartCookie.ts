import { createHash, randomBytes } from 'node:crypto';
import type { Cart } from '@/lib/contract';
import { json, privateCookie, readCookie } from './http';

// A cart belongs to whoever holds its random token. The browser keeps the
// token where scripts cannot read it; the database keeps only its hash.

const COOKIE = 'orion_cart';
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function newCartToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashCartToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function cartToken(request: Request): string | null {
  const token = readCookie(request, COOKIE);
  return token && TOKEN.test(token) ? token : null;
}

/** The cart as an answer that also keeps its cookie alive. */
export function cartResponse(cart: Cart, token: string | null): Response {
  return json(cart, 200, token ? [privateCookie(COOKIE, token, MAX_AGE_SECONDS)] : []);
}
