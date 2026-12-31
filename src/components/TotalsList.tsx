'use client';

import type { Totals } from '@/lib/contract';
import { copy, fill } from '@/lib/copy';
import { formatMoney } from '@/lib/money';

/** The amounts of a bag or an order, exactly as the server gave them. */
export function TotalsList({ totals, discountCode }: { totals: Totals; discountCode?: string | null }) {
  const words = copy.totals;
  return (
    <dl className="totals">
      <div><dt>{words.subtotal}</dt><dd className="num">{formatMoney(totals.subtotalCents)}</dd></div>
      {totals.discountCents > 0 ? (
        <div>
          <dt>{discountCode ? fill(words.discountCode, { code: discountCode }) : words.discount}</dt>
          <dd className="num">−{formatMoney(totals.discountCents)}</dd>
        </div>
      ) : null}
      <div>
        <dt>{words.shipping}</dt>
        <dd className="num">{totals.shippingCents === 0 ? words.free : formatMoney(totals.shippingCents)}</dd>
      </div>
      <div className="totals-sum"><dt>{words.total}</dt><dd className="num">{formatMoney(totals.totalCents)}</dd></div>
      <div className="caption"><dt>{words.vat}</dt><dd className="num">{formatMoney(totals.vatIncludedCents)}</dd></div>
    </dl>
  );
}
