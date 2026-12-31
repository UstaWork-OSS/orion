'use client';

import { useState } from 'react';
import { Photo } from '@/components/Photo';
import type { ProductDetail } from '@/lib/contract';
import { copy, fill } from '@/lib/copy';
import { productPhoto } from '@/lib/images';

/** The large photo and the small ones that change it. */
export function ProductGallery({ product }: { product: ProductDetail }) {
  const { card, photo, productPage: words } = copy;
  const [index, setIndex] = useState(0);
  const images = product.images.length > 0 ? product.images : [product.image];
  const shown = images[index] ?? images[0];
  const file = productPhoto(shown.slug, shown.view);
  const stamp =
    product.stock === 'sold_out' ? { text: card.soldOut, tone: 'stamp-accent' }
    : product.compareAtCents !== null ? { text: card.sale, tone: 'stamp-negative' }
    : product.isNew ? { text: card.isNew, tone: '' }
    : null;
  return (
    <section className="product-gallery" aria-label={words.photos}>
      <div className="product-main">
        <Photo key={shown.view} src={file} alt={shown.alt} priority />
        {stamp ? <span className={`stamp ${stamp.tone}`}>{stamp.text}</span> : null}
      </div>
      {images.length > 1 ? (
        <div className="product-thumbs">
          {images.map((image, position) => {
            const { alt } = image;
            return (
              <button
                key={image.view}
                type="button"
                className="product-thumb"
                aria-label={fill(words.showPhoto, { number: position + 1, alt })}
                aria-pressed={image === shown}
                onClick={() => setIndex(position)}
              >
                <Photo src={productPhoto(image.slug, image.view)} alt={alt} compact />
              </button>
            );
          })}
        </div>
      ) : null}
      {file ? <p className="photo-note">{photo.illustrative}</p> : null}
    </section>
  );
}
