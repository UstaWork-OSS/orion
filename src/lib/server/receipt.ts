import { createHmac, timingSafeEqual } from 'node:crypto';
import { appKey } from '@/lib/secret';
import { privateCookie, readCookie } from './http';

// Proof that this browser placed an order: the order codes it may open, signed
// so they cannot be made up, in a cookie scripts cannot read.

const COOKIE = 'orion_receipt';
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const MAX_CODES = 5;

export const ORDER_CODE = /^ORN-[A-Z0-9]{8}$/;

function signature(payload: string, key: Buffer): Buffer {
  return createHmac('sha256', key).update(payload).digest();
}

export function signReceipt(codes: string[], expiresAt: Date, key: Buffer = appKey('order-receipt')): string {
  const payload = `${codes.join('~')}.${Math.floor(expiresAt.getTime() / 1000)}`;
  return `${payload}.${signature(payload, key).toString('base64url')}`;
}

/** The order codes a receipt proves; none when it was altered or has ended. */
export function readReceipt(value: string | null, now: Date, key: Buffer = appKey('order-receipt')): string[] {
  const [codes, expires, given, ...rest] = (value ?? '').split('.');
  if (!codes || !expires || !given || rest.length > 0) return [];
  const actual = Buffer.from(given, 'base64url');
  const expected = signature(`${codes}.${expires}`, key);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return [];
  return Number(expires) * 1000 > now.getTime() ? codes.split('~') : [];
}

export function holdsReceipt(request: Request, code: string): boolean {
  return readReceipt(readCookie(request, COOKIE), new Date()).includes(code);
}

/** The browser's receipt with this order added; the oldest ones drop off. */
export function receiptCookie(request: Request, code: string): string {
  const now = new Date();
  const earlier = readReceipt(readCookie(request, COOKIE), now).filter((other) => other !== code);
  const expiresAt = new Date(now.getTime() + MAX_AGE_SECONDS * 1000);
  return privateCookie(COOKIE, signReceipt([...earlier, code].slice(-MAX_CODES), expiresAt), MAX_AGE_SECONDS);
}
