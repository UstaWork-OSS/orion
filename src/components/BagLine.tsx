'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { useCopy, useLang } from '@/components/LangProvider';
import { Photo } from '@/components/Photo';
import type { CartLine } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { productPhoto } from '@/lib/images';
import { localize } from '@/lib/lang';
import { formatMoney } from '@/lib/money';

/** The most of one variant the API takes. */
const MAX_QUANTITY = 20;

type Props = {
  line: CartLine;
  onQuantity: (quantity: number) => Promise<unknown>;
  onRemove: () => void;
  onLeave: () => void;
};

export function BagLine({ line, onQuantity, onRemove, onLeave }: Props) {
  const lang = useLang();
  const { bag } = useCopy();
  // What the person asked for, shown until the server has answered.
  const [wanted, setWanted] = useState<number | null>(null);
  const title = localize(line.title, lang);
  const options = [line.color, line.size].flatMap((option) => (option ? [localize(option, lang)] : []));
  const quantity = wanted ?? line.quantity;
  const most = Math.min(MAX_QUANTITY, line.available);

  async function change(next: number) {
    if (next < 1 || (next > quantity && next > most)) return;
    setWanted(next);
    await onQuantity(next);
    setWanted((current) => (current === next ? null : current));
  }

  return (
    <li className="bag-line">
      <Photo src={productPhoto(line.image.slug, line.image.view)} alt={localize(line.image.alt, lang)} compact />
      <div className="bag-line-main">
        <Link href={`/product/${line.productSlug}`} onClick={onLeave}>{title}</Link>
        {options.length > 0 ? <p className="caption">{options.join(' · ')}</p> : null}
        <p className="caption num">{fill(bag.each, { amount: formatMoney(line.unitPriceKurus, lang) })}</p>
        {line.problem === 'sold_out' ? <p className="field-error">{bag.soldOut}</p> : null}
        {line.problem === 'insufficient_stock' ? (
          <p className="field-error">
            {fill(bag.onlyLeft, { count: line.available })}{' '}
            <button type="button" className="link-button" onClick={() => void change(most)}>
              {fill(bag.reduceTo, { count: most })}
            </button>
          </p>
        ) : null}
        <div className="cluster">
          {line.problem === 'sold_out' ? null : (
            <div className="stepper" role="group" aria-label={fill(bag.quantity, { title })}>
              <button type="button" aria-label={bag.fewer} aria-disabled={quantity <= 1} onClick={() => void change(quantity - 1)}>
                <Icon name="minus" size={16} />
              </button>
              <span className="num" aria-live="polite">{quantity}</span>
              <button type="button" aria-label={bag.more} aria-disabled={quantity >= most} onClick={() => void change(quantity + 1)}>
                <Icon name="plus" size={16} />
              </button>
            </div>
          )}
          <button type="button" className="link-button" aria-label={fill(bag.removeItem, { title })} onClick={onRemove}>
            {bag.remove}
          </button>
        </div>
      </div>
      <strong className="num">{formatMoney(line.lineTotalKurus, lang)}</strong>
    </li>
  );
}
