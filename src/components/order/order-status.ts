import type { Lang, OrderStatus, TrackingResult } from '@/lib/contract';

const FLOW = ['pending', 'paid', 'packed', 'shipped', 'delivered'] as const satisfies readonly OrderStatus[];

export type OrderStep = { status: OrderStatus; at: string | null; current: boolean };

/** When the order last reached a status, or null when that is not recorded. */
export function reachedAt(events: TrackingResult['events'], status: OrderStatus): string | null {
  return events.filter((event) => event.status === status).at(-1)?.at ?? null;
}

/**
 * The way of an order from received to delivered; empty for a cancelled one.
 * Cash is paid at the door, so its payment is a step only when recorded.
 */
export function orderSteps({ status, paymentMethod, events }: Pick<TrackingResult, 'status' | 'paymentMethod' | 'events'>): OrderStep[] {
  if (status === 'cancelled') return [];
  const showPaid = paymentMethod === 'bank_transfer' || status === 'paid' || reachedAt(events, 'paid') !== null;
  const steps = FLOW.filter((step) => step !== 'paid' || showPaid);
  const present = steps.indexOf(status);
  return steps.map((step, index) => ({
    status: step,
    at: index <= present ? reachedAt(events, step) : null,
    current: index === present,
  }));
}

/** A moment as a day in Türkiye, whatever the reader's own time zone. */
export function formatDay(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeZone: 'Europe/Istanbul' }).format(new Date(iso));
}
