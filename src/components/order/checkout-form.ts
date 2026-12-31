import type { ApiError, CreateOrderRequest } from '@/lib/contract';

/** What the buyer types, in the order it stands on the screen. */
export const DETAIL_NAMES = ['email', 'phone', 'fullName', 'addressLine', 'district', 'city', 'postalCode'] as const;

export type DetailName = (typeof DETAIL_NAMES)[number];
export type Details = Pick<CreateOrderRequest, DetailName>;
export type FieldProblems = NonNullable<ApiError['error']['fields']>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return EMAIL.test(value);
}

function isPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '').length;
  return /^\+?[\d\s().-]+$/.test(value) && digits >= 10 && digits <= 15;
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
    district: readText(data, 'district'),
    city: readText(data, 'city'),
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
  if (details.phone && !isPhone(details.phone)) problems.phone = 'invalid';
  if (details.postalCode && !/^\d{5}$/.test(details.postalCode)) problems.postalCode = 'invalid';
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
