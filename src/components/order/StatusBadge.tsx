'use client';

import type { OrderStatus } from '@/lib/contract';
import { copy } from '@/lib/copy';

const TONES: Record<OrderStatus, string> = {
  pending: 'badge-warning',
  paid: 'badge-info',
  packed: 'badge-info',
  shipped: 'badge-info',
  delivered: 'badge-positive',
  cancelled: 'badge-negative',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge ${TONES[status]}`}>{copy.status[status]}</span>;
}
