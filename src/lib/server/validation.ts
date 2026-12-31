import type {
  AddCartItemRequest,
  ApplyDiscountRequest,
  CategorySlug,
  CreateOrderRequest,
  ProductQuery,
  ProductSort,
  TrackingRequest,
  UpdateCartItemRequest,
} from '@/lib/contract';
import { ApiFailure, type FieldProblems } from './http';

// Every accepted field is named here; anything else a request carries is
// never looked at.

export const MAX_QUANTITY = 20;
export const MAX_SEARCH_LENGTH = 100;
export const CATEGORY_SLUGS: readonly CategorySlug[] = ['kitchen', 'textiles', 'lighting', 'decor'];
export const PRODUCT_SORTS: readonly ProductSort[] = ['featured', 'newest', 'price_asc', 'price_desc'];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EMAIL = /^[^\s@<>"(),;:\\]+@[^\s@<>"(),;:\\]+\.[^\s@<>"(),;:\\.]{2,}$/;
const PHONE = /^\+?(?:[ ()-]*\d){7,15}$/;
/** 3 to 10 letters, digits, spaces or hyphens, with a letter or digit at both ends. */
const POSTAL_CODE = /^[a-z0-9][a-z0-9 -]{1,8}[a-z0-9]$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export function isSlug(value: string): boolean {
  return value.length <= 80 && SLUG.test(value);
}

type TextRules = { max: number; min?: number; pattern?: RegExp; optional?: boolean; multiline?: boolean };

class Fields {
  private readonly problems: FieldProblems = {};

  constructor(private readonly body: Record<string, unknown>) {}

  text(name: string, { max, min = 1, pattern, optional = false, multiline = false }: TextRules): string {
    const raw = Object.hasOwn(this.body, name) ? this.body[name] : undefined;
    if (raw !== undefined && raw !== null && typeof raw !== 'string') return this.reject(name, 'invalid');
    const value = (raw ?? '').normalize('NFC').trim();
    if (value === '') return optional ? '' : this.reject(name, 'required');
    if (value.length > max) return this.reject(name, 'too_long');
    const visible = multiline ? value.replace(/[\r\n\t]/g, '') : value;
    if (/\p{Cc}/u.test(visible) || value.length < min || (pattern && !pattern.test(value))) {
      return this.reject(name, 'invalid');
    }
    return value;
  }

  integer(name: string, min: number, max: number): number {
    const raw = Object.hasOwn(this.body, name) ? this.body[name] : undefined;
    if (raw === undefined || raw === null) this.reject(name, 'required');
    else if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= min && raw <= max) return raw;
    else this.reject(name, 'invalid');
    return min;
  }

  oneOf<T extends string>(name: string, allowed: readonly T[]): T {
    const value = this.text(name, { max: 40 });
    const found = allowed.find((option) => option === value);
    if (found === undefined && !this.problems[name]) this.reject(name, 'invalid');
    return found ?? allowed[0];
  }

  /** Stops the request when any field had a problem. */
  check(): void {
    if (Object.keys(this.problems).length > 0) throw new ApiFailure('invalid_input', { fields: this.problems });
  }

  private reject(name: string, problem: FieldProblems[string]): string {
    this.problems[name] = problem;
    return '';
  }
}

export function parseAddItem(body: Record<string, unknown>): AddCartItemRequest {
  const fields = new Fields(body);
  const variantId = fields.text('variantId', { max: 36, pattern: UUID }).toLowerCase();
  const quantity = fields.integer('quantity', 1, MAX_QUANTITY);
  fields.check();
  return { variantId, quantity };
}

export function parseUpdateItem(body: Record<string, unknown>): UpdateCartItemRequest {
  const fields = new Fields(body);
  const quantity = fields.integer('quantity', 1, MAX_QUANTITY);
  fields.check();
  return { quantity };
}

export function parseDiscountCode(body: Record<string, unknown>): ApplyDiscountRequest {
  const fields = new Fields(body);
  const code = fields.text('code', { max: 32 }).toUpperCase();
  fields.check();
  return { code };
}

export function parseTracking(body: Record<string, unknown>): TrackingRequest {
  const fields = new Fields(body);
  const code = fields.text('code', { max: 32 }).toUpperCase();
  const email = fields.text('email', { max: 254, pattern: EMAIL }).toLowerCase();
  fields.check();
  return { code, email };
}

export function parseCreateOrder(body: Record<string, unknown>): CreateOrderRequest {
  const fields = new Fields(body);
  const order: CreateOrderRequest = {
    idempotencyKey: fields.text('idempotencyKey', { max: 36, pattern: UUID }).toLowerCase(),
    expectedTotalCents: fields.integer('expectedTotalCents', 0, Number.MAX_SAFE_INTEGER),
    email: fields.text('email', { max: 254, pattern: EMAIL }).toLowerCase(),
    fullName: fields.text('fullName', { min: 2, max: 120 }),
    phone: fields.text('phone', { max: 30, pattern: PHONE }),
    addressLine: fields.text('addressLine', { min: 5, max: 300 }),
    region: fields.text('region', { max: 80 }),
    city: fields.text('city', { max: 80 }),
    postalCode: fields.text('postalCode', { max: 10, pattern: POSTAL_CODE }),
    note: fields.text('note', { max: 500, optional: true, multiline: true }),
    paymentMethod: fields.oneOf('paymentMethod', ['cash_on_delivery', 'bank_transfer'] as const),
  };
  fields.check();
  return order;
}

/** Reads the catalogue's address parameters; empty ones count as absent. */
export function parseProductQuery(params: URLSearchParams): ProductQuery {
  const problems: FieldProblems = {};
  const query: ProductQuery = {};
  const given = (name: string) => params.get(name)?.trim() || undefined;
  const whole = (name: string): number | undefined => {
    const value = given(name);
    if (value === undefined) return undefined;
    if (/^\d{1,9}$/.test(value)) return Number(value);
    problems[name] = 'invalid';
    return undefined;
  };

  const q = given('q');
  if (q !== undefined && q.length > MAX_SEARCH_LENGTH) problems.q = 'too_long';
  else if (q !== undefined) query.q = q;

  const category = given('category');
  query.category = CATEGORY_SLUGS.find((slug) => slug === category);
  if (category !== undefined && !query.category) problems.category = 'invalid';

  const collection = given('collection');
  if (collection !== undefined && !isSlug(collection)) problems.collection = 'invalid';
  else query.collection = collection;

  const color = given('color');
  if (color !== undefined && !isSlug(color)) problems.color = 'invalid';
  else query.color = color;

  query.minCents = whole('minCents');
  query.maxCents = whole('maxCents');
  if (query.minCents !== undefined && query.maxCents !== undefined && query.minCents > query.maxCents) {
    problems.maxCents = 'invalid';
  }

  const inStock = given('inStock');
  if (inStock !== undefined && inStock !== 'true' && inStock !== 'false') problems.inStock = 'invalid';
  else query.inStock = inStock === 'true';

  const sort = given('sort');
  query.sort = PRODUCT_SORTS.find((option) => option === sort);
  if (sort !== undefined && !query.sort) problems.sort = 'invalid';

  query.page = whole('page');
  if (query.page === 0) problems.page = 'invalid';

  if (Object.keys(problems).length > 0) throw new ApiFailure('invalid_input', { fields: problems });
  return query;
}
