'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useCopy } from '@/components/LangProvider';
import { useToast } from '@/components/ToastProvider';
import type { ApiErrorCode, Cart } from '@/lib/contract';
import { storefront, toFailure } from '@/lib/storefront-client';

/** Null when the change was made, else why it was not. */
type Outcome = Promise<ApiErrorCode | null>;

type CartValue = {
  /** Null until the first answer. */
  cart: Cart | null;
  /** The last reading of the cart failed. */
  failed: boolean;
  /** A request is under way. */
  busy: boolean;
  isOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  refresh: () => Outcome;
  /** Takes over a cart another request brought back (cart_changed, out_of_stock). */
  replaceCart: (cart: Cart) => void;
  /** Adds and opens the bag; a failure is shown as a toast. */
  add: (variantId: string, quantity: number) => Outcome;
  setQuantity: (variantId: string, quantity: number) => Outcome;
  remove: (variantId: string) => Outcome;
  applyCode: (code: string) => Outcome;
  removeCode: () => Outcome;
};

const CartContext = createContext<CartValue | null>(null);

export function useCart(): CartValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart needs a CartProvider above it');
  return value;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { apiErrors } = useCopy();
  const showToast = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // One request at a time, so an older answer never replaces a newer cart.
  const run = useCallback((task: () => Promise<Cart>): Outcome => {
    const outcome = queue.current.then(async () => {
      setPending((count) => count + 1);
      try {
        setCart(await task());
        setFailed(false);
        return null;
      } catch (error) {
        const failure = toFailure(error);
        if (failure.cart) setCart(failure.cart);
        return failure.code;
      } finally {
        setPending((count) => count - 1);
      }
    });
    queue.current = outcome;
    return outcome;
  }, []);

  const refresh = useCallback(async () => {
    const code = await run(storefront.cart);
    setFailed(code !== null);
    return code;
  }, [run]);

  // Another tab may have changed the bag, and stock moves on.
  useEffect(() => {
    const reread = () => void refresh();
    reread();
    window.addEventListener('focus', reread);
    return () => window.removeEventListener('focus', reread);
  }, [refresh]);

  const value = useMemo<CartValue>(() => {
    const changeLine = async (task: () => Promise<Cart>) => {
      const code = await run(task);
      if (code === 'not_found') void refresh();
      return code;
    };
    return {
      cart,
      failed,
      busy: pending > 0,
      isOpen,
      openBag: () => {
        setIsOpen(true);
        void refresh();
      },
      closeBag: () => setIsOpen(false),
      refresh,
      replaceCart: setCart,
      add: async (variantId, quantity) => {
        const code = await run(() => storefront.addItem({ variantId, quantity }));
        if (code) showToast(apiErrors[code]);
        else setIsOpen(true);
        return code;
      },
      setQuantity: (variantId, quantity) => changeLine(() => storefront.setQuantity(variantId, { quantity })),
      remove: (variantId) => changeLine(() => storefront.removeItem(variantId)),
      applyCode: (code) => run(() => storefront.applyDiscount({ code })),
      removeCode: () => run(storefront.removeDiscount),
    };
  }, [apiErrors, cart, failed, isOpen, pending, refresh, run, showToast]);

  return <CartContext value={value}>{children}</CartContext>;
}
