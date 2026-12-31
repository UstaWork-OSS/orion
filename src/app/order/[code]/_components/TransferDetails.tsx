'use client';

import { useCopy, useLang } from '@/components/LangProvider';
import { CopyButton } from '@/components/order/CopyButton';
import type { BankTransferDetails } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { formatMoney } from '@/lib/money';

/** Where to send the money, and what to write with it. */
export function TransferDetails({ bank, totalKurus }: { bank: BankTransferDetails; totalKurus: number }) {
  const lang = useLang();
  const { confirmation } = useCopy();
  const rows = [
    { label: confirmation.bankName, value: bank.bankName, copies: false },
    { label: confirmation.accountHolder, value: bank.accountHolder, copies: true },
    { label: confirmation.iban, value: bank.iban, copies: true },
    { label: confirmation.reference, value: bank.reference, copies: true },
  ];
  return (
    <section className="card" aria-labelledby="order-transfer">
      <div className="card-header"><h2 className="card-title" id="order-transfer">{confirmation.transfer}</h2></div>
      <div className="card-body stack">
        {bank.isExample ? <p className="callout callout-warning">{confirmation.exampleBank}</p> : null}
        <p>{fill(confirmation.transferIntro, { amount: formatMoney(totalKurus, lang) })}</p>
        <dl className="order-facts">
          {rows.map(({ label, value, copies }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
              {copies ? <dd><CopyButton value={value} what={label} /></dd> : null}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
