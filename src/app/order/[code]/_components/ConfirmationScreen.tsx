'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { useCopy, useLang } from '@/components/LangProvider';
import { CopyButton } from '@/components/order/CopyButton';
import { formatDay } from '@/components/order/order-status';
import { OrderLines } from '@/components/order/OrderLines';
import { StatusBadge } from '@/components/order/StatusBadge';
import { TotalsList } from '@/components/TotalsList';
import type { ApiErrorCode, OrderConfirmation } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { storefront, toFailure } from '@/lib/storefront-client';
import { TransferDetails } from './TransferDetails';

export function ConfirmationScreen({ code }: { code: string }) {
  const lang = useLang();
  const { apiErrors, checkout, confirmation, loading } = useCopy();
  const [order, setOrder] = useState<OrderConfirmation | null>(null);
  const [problem, setProblem] = useState<ApiErrorCode | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    storefront.order(code).then(
      (answer) => {
        if (!left) setOrder(answer);
      },
      (error: unknown) => {
        if (!left) setProblem(toFailure(error).code);
      },
    );
    return () => {
      left = true;
    };
  }, [attempt, code]);

  if (problem === 'not_found') {
    return (
      <section className="empty-state" aria-labelledby="order-refused">
        <h1 id="order-refused">{confirmation.refusedTitle}</h1>
        <p>{confirmation.refusedBody}</p>
        <Link className="btn btn-primary" href={`/tracking?code=${encodeURIComponent(code)}`}>{confirmation.refusedAction}</Link>
      </section>
    );
  }
  if (problem) {
    const retry = () => {
      setProblem(null);
      setAttempt((count) => count + 1);
    };
    return <ErrorState body={problem === 'rate_limited' ? apiErrors.rate_limited : confirmation.failed} onRetry={retry} />;
  }
  if (!order) {
    return (
      <div className="stack" aria-busy="true">
        <h1 className="visually-hidden">{confirmation.title}</h1>
        <p className="visually-hidden" role="status">{loading}</p>
        <div className="skeleton" style={{ height: 140 }} />
        <div className="order-columns">
          <div className="skeleton" style={{ height: 320 }} />
          <div className="skeleton" style={{ height: 320 }} />
        </div>
      </div>
    );
  }

  const cancelled = order.status === 'cancelled';
  const awaitsTransfer = order.status === 'pending' && order.paymentMethod === 'bank_transfer';
  const next = order.paymentMethod === 'bank_transfer'
    ? [confirmation.nextTransfer, confirmation.nextPackPaid, confirmation.nextShip]
    : [confirmation.nextPack, confirmation.nextShip, confirmation.nextCash];
  return (
    <>
      <div className="order-head">
        {cancelled ? null : <span className="stamp stamp-positive">{confirmation.stamp}</span>}
        <h1>{cancelled ? confirmation.cancelled : confirmation.thanks}</h1>
        <div className="cluster">
          <span className="visually-hidden">{confirmation.code}</span>
          <span className="code">{order.code}</span>
          <CopyButton value={order.code} what={confirmation.code} />
          <StatusBadge status={order.status} />
        </div>
        <p className="small muted">{fill(confirmation.placed, { date: formatDay(order.createdAt, lang) })}</p>
        <p>{fill(confirmation.keep, { email: order.email })}</p>
        <div className="cluster">
          <Link className="btn btn-primary" href={`/tracking?code=${encodeURIComponent(order.code)}`}>{confirmation.track}</Link>
          <Link className="btn btn-secondary" href="/shop">{confirmation.keepShopping}</Link>
        </div>
      </div>
      <div className="order-columns">
        <div className="stack">
          {awaitsTransfer && order.bankTransfer ? <TransferDetails bank={order.bankTransfer} totalKurus={order.totals.totalKurus} /> : null}
          {order.status === 'pending' ? (
            <section className="card" aria-labelledby="order-next">
              <div className="card-header"><h2 className="card-title" id="order-next">{confirmation.next}</h2></div>
              <div className="card-body">
                <ol className="order-next">{next.map((step) => <li key={step}>{step}</li>)}</ol>
              </div>
            </section>
          ) : null}
          <section className="card" aria-labelledby="order-address">
            <div className="card-header"><h2 className="card-title" id="order-address">{confirmation.address}</h2></div>
            <div className="card-body stack">
              <address className="order-address">
                {order.fullName}<br />
                {order.addressLine}<br />
                {order.postalCode} {order.district}, {order.city}<br />
                {order.phone}
              </address>
              <p className="small muted">
                {confirmation.payment}: {order.paymentMethod === 'bank_transfer' ? checkout.bank : checkout.cash}
              </p>
            </div>
          </section>
        </div>
        <section className="card" aria-labelledby="order-items">
          <div className="card-header"><h2 className="card-title" id="order-items">{confirmation.items}</h2></div>
          <div className="card-body stack">
            <OrderLines lines={order.lines} />
            <TotalsList totals={order.totals} discountCode={order.discountCode} />
          </div>
        </section>
      </div>
    </>
  );
}
