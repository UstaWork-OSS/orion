'use client';

import Link from 'next/link';
import { Photo } from '@/components/Photo';
import type { ProductCard as Product } from '@/lib/contract';
import { copy, fill } from '@/lib/copy';
import { productPhoto } from '@/lib/images';
import { formatMoney } from '@/lib/money';

/** One product in a grid. The whole card leads to the product. */
export function ProductCard({ product }: { product: Product }) {
  const { card } = copy;
  const { colors, compareAtCents, fromPriceCents, hasPriceRange, image, stock } = product;
  const price = formatMoney(fromPriceCents);
  const stamp =
    stock === 'sold_out' ? { text: card.soldOut, tone: 'stamp-accent' }
    : compareAtCents !== null ? { text: card.sale, tone: 'stamp-negative' }
    : product.isNew ? { text: card.isNew, tone: '' }
    : null;
  return (
    <article className="product-card">
      <Photo src={productPhoto(image.slug, image.view)} alt={image.alt} />
      {stamp ? <span className={`stamp ${stamp.tone}`}>{stamp.text}</span> : null}
      <h3><Link href={`/product/${product.slug}`}>{product.title}</Link></h3>
      <p className="price">
        {hasPriceRange ? fill(card.from, { amount: price }) : price}
        {compareAtCents !== null ? (
          <>
            {' '}
            <span className="visually-hidden">{card.was}</span>
            <s>{formatMoney(compareAtCents)}</s>
          </>
        ) : null}
      </p>
      {stock === 'low_stock' ? <span className="badge badge-warning">{card.lowStock}</span> : null}
      {colors.length > 1 ? (
        <span className="swatches" role="img" aria-label={colors.map((color) => color.label).join(', ')}>
          {colors.map((color) => <i key={color.key} style={{ backgroundColor: color.hex }} />)}
        </span>
      ) : null}
    </article>
  );
}
