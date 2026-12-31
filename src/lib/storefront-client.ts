import type {
  AddCartItemRequest,
  ApiError,
  ApiErrorCode,
  ApplyDiscountRequest,
  Cart,
  CreateOrderRequest,
  CreateOrderResponse,
  OrderConfirmation,
  ProductDetail,
  ProductList,
  ProductQuery,
  Store,
  TrackingRequest,
  TrackingResult,
  UpdateCartItemRequest,
} from '@/lib/contract';

type Fields = NonNullable<ApiError['error']['fields']>;

/** An answer that was not a success, or no answer at all (server_error). */
export class ApiFailure extends Error {
  readonly code: ApiErrorCode;
  readonly fields: Fields;
  /** The current cart, when the server sent it along. */
  readonly cart: Cart | null;

  constructor(code: ApiErrorCode, fields: Fields = {}, cart: Cart | null = null) {
    super(code);
    this.name = 'ApiFailure';
    this.code = code;
    this.fields = fields;
    this.cart = cart;
  }
}

/** Any thrown value as an ApiFailure. */
export function toFailure(error: unknown): ApiFailure {
  return error instanceof ApiFailure ? error : new ApiFailure('server_error');
}

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal };

async function send<T>(path: string, { method = 'GET', body, signal }: Options = {}): Promise<T> {
  let response: Response;
  let answer: unknown;
  try {
    response = await fetch(path, {
      method,
      signal,
      cache: 'no-store',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    answer = await response.json();
  } catch {
    throw new ApiFailure('server_error');
  }
  if (response.ok) return answer as T;
  const error = (answer as Partial<ApiError> | null)?.error;
  throw new ApiFailure(error?.code ?? 'server_error', error?.fields, error?.cart);
}

const itemPath = (variantId: string) => `/api/cart/items/${encodeURIComponent(variantId)}`;

/** The address of a product list; what is not asked for is left out. */
export function productsPath(query: ProductQuery): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== '' && value !== false) params.set(name, String(value));
  }
  const search = params.toString();
  return search ? `/api/products?${search}` : '/api/products';
}

/** The agreed storefront API, for client components. Each call throws ApiFailure. */
export const storefront = {
  store: (signal?: AbortSignal) => send<Store>('/api/store', { signal }),
  products: (query: ProductQuery, signal?: AbortSignal) => send<ProductList>(productsPath(query), { signal }),
  product: (slug: string, signal?: AbortSignal) =>
    send<ProductDetail>(`/api/products/${encodeURIComponent(slug)}`, { signal }),
  cart: () => send<Cart>('/api/cart'),
  addItem: (body: AddCartItemRequest) => send<Cart>('/api/cart/items', { method: 'POST', body }),
  setQuantity: (variantId: string, body: UpdateCartItemRequest) =>
    send<Cart>(itemPath(variantId), { method: 'PATCH', body }),
  removeItem: (variantId: string) => send<Cart>(itemPath(variantId), { method: 'DELETE' }),
  applyDiscount: (body: ApplyDiscountRequest) => send<Cart>('/api/cart/discount', { method: 'PUT', body }),
  removeDiscount: () => send<Cart>('/api/cart/discount', { method: 'DELETE' }),
  createOrder: (body: CreateOrderRequest) => send<CreateOrderResponse>('/api/orders', { method: 'POST', body }),
  order: (code: string) => send<OrderConfirmation>(`/api/orders/${encodeURIComponent(code)}`),
  track: (body: TrackingRequest) => send<TrackingResult>('/api/tracking', { method: 'POST', body }),
};
