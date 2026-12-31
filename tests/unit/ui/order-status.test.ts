import { describe, expect, it } from 'vitest';
import { formatDay, orderSteps } from '@/components/order/order-status';

const received = { status: 'pending', at: '2026-01-05T09:00:00Z' } as const;

describe('orderSteps', () => {
  it('shows the payment step for a transfer and marks the present one', () => {
    const steps = orderSteps({ status: 'paid', paymentMethod: 'bank_transfer', events: [received, { status: 'paid', at: '2026-01-06T09:00:00Z' }] });
    expect(steps.map(({ status }) => status)).toEqual(['pending', 'paid', 'packed', 'shipped', 'delivered']);
    expect(steps.filter(({ current }) => current)).toEqual([{ status: 'paid', at: '2026-01-06T09:00:00Z', current: true }]);
    expect(steps[2].at).toBeNull();
  });

  it('leaves the payment step out for cash until it is recorded', () => {
    const cash = { status: 'packed', paymentMethod: 'cash_on_delivery' } as const;
    expect(orderSteps({ ...cash, events: [received] })).toHaveLength(4);
    expect(orderSteps({ ...cash, events: [received, { status: 'paid', at: received.at }] })).toHaveLength(5);
  });

  it('has no steps for a cancelled order', () => {
    expect(orderSteps({ status: 'cancelled', paymentMethod: 'bank_transfer', events: [received] })).toEqual([]);
  });
});

describe('formatDay', () => {
  it('gives the day in Türkiye', () => {
    expect(formatDay('2026-01-05T22:30:00Z', 'en')).toBe('6 Jan 2026');
    expect(formatDay('2026-01-05T22:30:00Z', 'tr')).toBe('6 Oca 2026');
  });
});
