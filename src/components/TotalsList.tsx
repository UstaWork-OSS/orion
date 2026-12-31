'use client';

import { useCopy, useLang } from '@/components/LangProvider';
import type { Totals } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { formatMoney } from '@/lib/money';

/** The amounts of a bag or an order, exactly as the server gave them. */
export function TotalsList({ totals, discountCode }: { totals: Totals; discountCode?: string | null }) {
  const lang = useLang();
  const copy = useCopy().totals;
  const money = (kurus: number) => formatMoney(kurus, lang);
  return (
    <dl className="totals">
      <div><dt>{copy.subtotal}</dt><dd className="num">{money(totals.subtotalKurus)}</dd></div>
      {totals.discountKurus > 0 ? (
        <div>
          <dt>{discountCode ? fill(copy.discountCode, { code: discountCode }) : copy.discount}</dt>
          <dd className="num">−{money(totals.discountKurus)}</dd>
        </div>
      ) : null}
      <div>
        <dt>{copy.shipping}</dt>
        <dd className="num">{totals.shippingKurus === 0 ? copy.free : money(totals.shippingKurus)}</dd>
      </div>
      <div className="totals-sum"><dt>{copy.total}</dt><dd className="num">{money(totals.totalKurus)}</dd></div>
      <div className="caption"><dt>{copy.vat}</dt><dd className="num">{money(totals.vatIncludedKurus)}</dd></div>
    </dl>
  );
}
