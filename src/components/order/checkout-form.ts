import type { ApiError, CreateOrderRequest } from '@/lib/contract';

/** What the buyer types, in the order it stands on the screen. */
export const DETAIL_NAMES = ['email', 'phone', 'fullName', 'addressLine', 'city', 'region', 'postalCode'] as const;

export type DetailName = (typeof DETAIL_NAMES)[number];
export type Details = Pick<CreateOrderRequest, DetailName>;
export type FieldProblems = NonNullable<ApiError['error']['fields']>;

/** 7 to 15 digits, with an optional leading + and separators. */
const PHONE = /^\+?(?:[ ()-]*\d){7,15}$/;
/** 3 to 10 letters, digits, spaces or hyphens, with a letter or digit at each end. */
const POSTAL_CODE = /^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return EMAIL.test(value);
}

export function readText(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export function readDetails(data: FormData): Details {
  return {
    email: readText(data, 'email'),
    phone: readText(data, 'phone'),
    fullName: readText(data, 'fullName'),
    addressLine: readText(data, 'addressLine'),
    city: readText(data, 'city'),
    region: readText(data, 'region'),
    postalCode: readText(data, 'postalCode'),
  };
}

/** A first check for the buyer's sake; the server decides. */
export function checkDetails(details: Details): FieldProblems {
  const problems: FieldProblems = {};
  for (const name of DETAIL_NAMES) {
    if (!details[name]) problems[name] = 'required';
  }
  if (details.email && !isEmail(details.email)) problems.email = 'invalid';
  if (details.phone && !PHONE.test(details.phone)) problems.phone = 'invalid';
  if (details.postalCode && !POSTAL_CODE.test(details.postalCode)) problems.postalCode = 'invalid';
  return problems;
}

/** A random UUID. crypto.randomUUID is missing on pages served without TLS. */
export function newIdempotencyKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}
