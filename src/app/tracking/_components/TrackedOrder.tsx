'use client';

import { useEffect, useRef } from 'react';
import { useCopy, useLang } from '@/components/LangProvider';
import { CopyButton } from '@/components/order/CopyButton';
import { formatDay, orderSteps, reachedAt } from '@/components/order/order-status';
import { OrderLines } from '@/components/order/OrderLines';
import { StatusBadge } from '@/components/order/StatusBadge';
import { TotalsList } from '@/components/TotalsList';
import type { TrackingResult } from '@/lib/contract';
import { fill } from '@/lib/copy';

function Shipment({ order }: { order: TrackingResult }) {
  const { tracking } = useCopy();
  const { carrier, trackingNumber } = order;
  const sent = order.status === 'shipped' || order.status === 'delivered';
  if (!carrier && !trackingNumber) return <p className="muted">{sent ? tracking.noNumber : tracking.notShipped}</p>;
  return (
    <dl className="order-facts">
      {carrier ? <div><dt>{tracking.carrier}</dt><dd>{carrier}</dd></div> : null}
      {trackingNumber ? (
        <div>
          <dt>{tracking.number}</dt>
          <dd className="mono">{trackingNumber}</dd>
          <dd><CopyButton value={trackingNumber} what={tracking.number} /></dd>
        </div>
      ) : null}
    </dl>
  );
}

/** The found order. Its title takes the focus, so the answer is read out. */
export function TrackedOrder({ order }: { order: TrackingResult }) {
  const lang = useLang();
  const { checkout, confirmation, status, tracking } = useCopy();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [order]);

  const cancelledAt = reachedAt(order.events, 'cancelled');
  return (
    <div className="stack">
      <section className="card" aria-labelledby="tracked-order">
        <div className="card-header">
          <h2 className="card-title tracking-title" id="tracked-order" ref={heading} tabIndex={-1}>{fill(tracking.order, { code: order.code })}</h2>
          <StatusBadge status={order.status} />
        </div>
        <div className="card-body stack">
          <p className="small muted">
            {fill(confirmation.placed, { date: formatDay(order.createdAt, lang) })} · {order.paymentMethod === 'bank_transfer' ? checkout.bank : checkout.cash}
          </p>
          {order.status === 'cancelled' ? (
            <div className="callout callout-negative">
              <p>
                {cancelledAt ? fill(tracking.cancelledOn, { date: formatDay(cancelledAt, lang) }) : tracking.cancelled}{' '}
                {tracking.cancelledHelp}
              </p>
            </div>
          ) : (
            <ol className="steps order-steps">
              {orderSteps(order).map((step) => (
                <li key={step.status} className="step" aria-current={step.current ? 'step' : undefined}>
                  <strong>{status[step.status]}</strong>
                  {step.at ? <p>{formatDay(step.at, lang)}</p> : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
      {order.status === 'cancelled' ? null : (
        <section className="card" aria-labelledby="tracked-shipment">
          <div className="card-header"><h2 className="card-title" id="tracked-shipment">{tracking.shipment}</h2></div>
          <div className="card-body"><Shipment order={order} /></div>
        </section>
      )}
      <section className="card" aria-labelledby="tracked-items">
        <div className="card-header"><h2 className="card-title" id="tracked-items">{tracking.items}</h2></div>
        <div className="card-body stack">
          <OrderLines lines={order.lines} />
          <TotalsList totals={order.totals} />
        </div>
      </section>
    </div>
  );
}
