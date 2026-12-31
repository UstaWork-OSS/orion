'use client';

import { useState } from 'react';
import { chooseColor, findVariant, firstChoice, hasColor, hasSize, MAX_QUANTITY } from '@/components/catalogue/product-options';
import { ProductOptions } from '@/components/catalogue/ProductOptions';
import { ProductTerms } from '@/components/catalogue/ProductTerms';
import { useCart } from '@/components/CartProvider';
import { Icon } from '@/components/Icon';
import { useCopy, useLang } from '@/components/LangProvider';
import { StoreText } from '@/components/StoreText';
import type { ProductDetail } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { localize } from '@/lib/lang';
import { formatMoney } from '@/lib/money';

type Props = {
  product: ProductDetail;
  /** The last reading of the stock failed. */
  stale: boolean;
  onRefresh: () => void;
};

/** Everything needed to choose a variant and put it in the bag. */
export function ProductBuy({ product, stale, onRefresh }: Props) {
  const lang = useLang();
  const { bag, card, productPage: copy } = useCopy();
  const { add } = useCart();
  const { variants } = product;
  const [choice, setChoice] = useState(() => firstChoice(variants));
  const [wanted, setWanted] = useState(1);
  const [adding, setAdding] = useState(false);

  const title = localize(product.title, lang);
  const variant = findVariant(variants, choice);
  const available = variant?.available ?? 0;
  const most = Math.min(MAX_QUANTITY, available);
  const quantity = Math.max(1, Math.min(wanted, most));
  const compareAt = variant ? variant.compareAtKurus : product.compareAtKurus;
  const stock =
    !variant || available === 0 ? { text: card.soldOut, tone: 'badge-negative' }
    : variant.stock === 'low_stock' ? { text: fill(bag.onlyLeft, { count: available }), tone: 'badge-warning' }
    : { text: card.inStock, tone: 'badge-positive' };

  async function addToBag() {
    if (!variant || adding) return;
    setAdding(true);
    const problem = await add(variant.id, quantity);
    setAdding(false);
    if (!problem) setWanted(1);
    onRefresh();
  }

  const specs = [
    [copy.materials, localize(product.materials, lang)],
    [copy.dimensions, localize(product.dimensions, lang)],
    [copy.care, localize(product.care, lang)],
    [copy.sku, variant?.sku ?? ''],
  ].filter(([, text]) => text);
  return (
    <div className="product-buy">
      <h1>{title}</h1>
      <div className="field">
        <p className="price">
          {formatMoney(variant?.priceKurus ?? product.fromPriceKurus, lang)}
          {compareAt !== null ? (
            <>
              {' '}
              <span className="visually-hidden">{card.was}</span>
              <s>{formatMoney(compareAt, lang)}</s>
            </>
          ) : null}
        </p>
        <p className="caption"><StoreText text={copy.vat} /></p>
      </div>
      <p className="product-text">{localize(product.description, lang)}</p>
      <ProductOptions
        title={copy.colour}
        items={product.colors.map(({ key, label, hex }) => ({ key, hex, label: localize(label, lang), available: hasColor(variants, key) }))}
        chosen={choice.color}
        onChoose={(color) => setChoice(chooseColor(variants, choice, color))}
      />
      <ProductOptions
        title={copy.size}
        items={product.sizes.map(({ key, label }) => ({ key, label: localize(label, lang), available: hasSize(variants, choice.color, key) }))}
        chosen={choice.size}
        onChoose={(size) => setChoice({ ...choice, size })}
      />
      <div role="status"><span className={`badge ${stock.tone}`}>{stock.text}</span></div>
      {stale ? <p className="hint">{copy.stale}</p> : null}
      <div className="product-add">
        <div className="stepper" role="group" aria-label={fill(bag.quantity, { title })}>
          <button type="button" aria-label={bag.fewer} aria-disabled={quantity <= 1} onClick={() => setWanted(Math.max(1, quantity - 1))}>
            <Icon name="minus" size={16} />
          </button>
          <span className="num" aria-live="polite">{quantity}</span>
          <button type="button" aria-label={bag.more} aria-disabled={quantity >= most} onClick={() => setWanted(Math.min(Math.max(1, most), quantity + 1))}>
            <Icon name="plus" size={16} />
          </button>
        </div>
        {/* Not disabled while sending, so the bag can give the focus back. */}
        <button type="button" className="btn btn-primary btn-lg" disabled={available === 0} aria-disabled={adding || undefined} onClick={() => void addToBag()}>
          {available === 0 ? card.soldOut : adding ? copy.adding : copy.add}
        </button>
      </div>
      <section className="product-details" aria-labelledby="product-details-title">
        <h2 id="product-details-title">{copy.details}</h2>
        <dl className="product-spec">
          {specs.map(([name, text]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <ProductTerms />
    </div>
  );
}
