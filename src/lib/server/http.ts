import type { ApiError, ApiErrorCode, Cart } from '@/lib/contract';
import { appUrl } from '@/lib/env';

// What every API route shares: one error shape, a size limit on bodies, the
// same-origin check and cookies.

export const MAX_BODY_BYTES = 16 * 1024;

export type FieldProblems = NonNullable<ApiError['error']['fields']>;

const STATUS: Record<ApiErrorCode, number> = {
  invalid_input: 400,
  forbidden_origin: 403,
  not_found: 404,
  cart_empty: 409,
  cart_changed: 409,
  out_of_stock: 409,
  idempotency_conflict: 409,
  discount_invalid: 422,
  discount_expired: 422,
  discount_used_up: 422,
  discount_minimum: 422,
  rate_limited: 429,
  server_error: 500,
};

type FailureDetail = {
  fields?: FieldProblems;
  cart?: Cart;
  /** Replaces the code's usual status (413 for a body that is too large). */
  status?: number;
  retryAfterSeconds?: number;
};

/** An answer other than success that the caller may see. */
export class ApiFailure extends Error {
  readonly code: ApiErrorCode;
  readonly detail: FailureDetail;

  constructor(code: ApiErrorCode, detail: FailureDetail = {}) {
    super(code);
    this.name = 'ApiFailure';
    this.code = code;
    this.detail = detail;
  }
}

export function json(body: unknown, status = 200, setCookies: string[] = []): Response {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  for (const cookie of setCookies) headers.append('Set-Cookie', cookie);
  return Response.json(body, { status, headers });
}

function failureResponse(failure: ApiFailure): Response {
  const { fields, cart, status, retryAfterSeconds } = failure.detail;
  const body: ApiError = {
    error: { code: failure.code, ...(fields ? { fields } : {}), ...(cart ? { cart } : {}) },
  };
  const response = json(body, status ?? STATUS[failure.code]);
  if (retryAfterSeconds !== undefined) response.headers.set('Retry-After', String(retryAfterSeconds));
  return response;
}

type Handler<C> = (request: Request, context: C) => Promise<Response>;

/** Wraps a handler so that whatever goes wrong is answered as ApiError. */
export function route<C>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiFailure) return failureResponse(error);
      // The kind of failure only: messages can quote what a buyer typed.
      const { name, code } = error as { name?: string; code?: string };
      console.error('api: request failed', name ?? '', code ?? '');
      return failureResponse(new ApiFailure('server_error'));
    }
  };
}

/** A route that changes something: only the shop's own pages may call it. */
export function mutation<C>(handler: Handler<C>): Handler<C> {
  return route(async (request, context) => {
    assertSameOrigin(request);
    return handler(request, context);
  });
}

/** Browsers send Origin with every mutation, so a missing one is refused. */
export function assertSameOrigin(request: Request, own: URL = appUrl()): void {
  if (request.headers.get('origin') !== own.origin) throw new ApiFailure('forbidden_origin');
}

/** The body as a JSON object, read no further than the limit. */
export async function readJson(request: Request, maxBytes = MAX_BODY_BYTES): Promise<Record<string, unknown>> {
  const tooLarge = () => new ApiFailure('invalid_input', { status: 413 });
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) throw tooLarge();
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json' || !request.body) throw new ApiFailure('invalid_input');

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiFailure('invalid_input');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new ApiFailure('invalid_input');
  return parsed as Record<string, unknown>;
}

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return null;
}

/** A Set-Cookie value scripts cannot read. The value must be cookie-safe. */
export function privateCookie(name: string, value: string, maxAgeSeconds: number, own: URL = appUrl()): string {
  const secure = own.protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=Lax${secure}`;
}
