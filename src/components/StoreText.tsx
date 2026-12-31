'use client';

import { useLang } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';
import { fill } from '@/lib/copy';
import { formatMoney, VAT_PERCENT } from '@/lib/money';

type Props = {
  /** May name {vat}, {fee} (delivery) and {amount} (free delivery from). */
  text: string;
  /** Shown until the store's details are known; needed with {fee} or {amount}. */
  fallback?: string;
};

/** A sentence with the store's own amounts in it. */
export function StoreText({ text, fallback }: Props) {
  const lang = useLang();
  const { store } = useStore();
  if (!store) return fallback ?? fill(text, { vat: VAT_PERCENT });
  return fill(text, {
    vat: store.vatPercent,
    fee: formatMoney(store.shippingKurus, lang),
    amount: formatMoney(store.freeShippingFromKurus, lang),
  });
}
