'use client';

import Link from 'next/link';
import { useCopy, useLang } from '@/components/LangProvider';
import { Photo } from '@/components/Photo';
import type { ProductCard as Product } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { productPhoto } from '@/lib/images';
import { localize } from '@/lib/lang';
import { formatMoney } from '@/lib/money';

/** One product in a grid. The whole card leads to the product. */
export function ProductCard({ product }: { product: Product }) {
  const lang = useLang();
  const { card } = useCopy();
  const { colors, compareAtKurus, fromPriceKurus, hasPriceRange, image, stock } = product;
  const price = formatMoney(fromPriceKurus, lang);
  const stamp =
    stock === 'sold_out' ? { text: card.soldOut, tone: 'stamp-accent' }
    : compareAtKurus !== null ? { text: card.sale, tone: 'stamp-negative' }
    : product.isNew ? { text: card.isNew, tone: '' }
    : null;
  return (
    <article className="product-card">
      <Photo src={productPhoto(image.slug, image.view)} alt={localize(image.alt, lang)} />
      {stamp ? <span className={`stamp ${stamp.tone}`}>{stamp.text}</span> : null}
      <h3><Link href={`/product/${product.slug}`}>{localize(product.title, lang)}</Link></h3>
      <p className="price">
        {hasPriceRange ? fill(card.from, { amount: price }) : price}
        {compareAtKurus !== null ? (
          <>
            {' '}
            <span className="visually-hidden">{card.was}</span>
            <s>{formatMoney(compareAtKurus, lang)}</s>
          </>
        ) : null}
      </p>
      {stock === 'low_stock' ? <span className="badge badge-warning">{card.lowStock}</span> : null}
      {colors.length > 1 ? (
        <span className="swatches" role="img" aria-label={colors.map((color) => localize(color.label, lang)).join(', ')}>
          {colors.map((color) => <i key={color.key} style={{ backgroundColor: color.hex }} />)}
        </span>
      ) : null}
    </article>
  );
}
