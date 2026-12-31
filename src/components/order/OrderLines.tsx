'use client';

import Link from 'next/link';
import { Photo } from '@/components/Photo';
import type { CartLine, OrderLine } from '@/lib/contract';
import { copy, fill } from '@/lib/copy';
import { productPhoto } from '@/lib/images';
import { formatMoney } from '@/lib/money';

type Line = OrderLine & Partial<Pick<CartLine, 'problem' | 'available'>>;

/** The pieces of an order, or of the bag about to become one. */
export function OrderLines({ lines }: { lines: Line[] }) {
  const { bag } = copy;
  return (
    <ul className="bag-lines">
      {lines.map((line, index) => {
        const options = [line.color, line.size].filter(Boolean);
        return (
          <li key={`${line.productSlug}-${index}`} className="bag-line">
            <Photo src={productPhoto(line.image.slug, line.image.view)} alt={line.image.alt} compact />
            <div className="bag-line-main">
              <Link href={`/product/${encodeURIComponent(line.productSlug)}`}>{line.title}</Link>
              {options.length > 0 ? <p className="caption">{options.join(' · ')}</p> : null}
              <p className="caption num">{line.quantity} × {formatMoney(line.unitPriceCents)}</p>
              {line.problem === 'sold_out' ? <p className="field-error">{bag.soldOut}</p> : null}
              {line.problem === 'insufficient_stock' ? <p className="field-error">{fill(bag.onlyLeft, { count: line.available ?? 0 })}</p> : null}
            </div>
            <strong className="num">{formatMoney(line.lineTotalCents)}</strong>
          </li>
        );
      })}
    </ul>
  );
}
