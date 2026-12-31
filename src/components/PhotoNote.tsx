'use client';

import type { ProductImage } from '@/lib/contract';
import { copy } from '@/lib/copy';
import { productPhoto } from '@/lib/images';

/** Says that the product photos are illustrative, once there is one to see. */
export function PhotoNote({ images, className = '' }: { images: ProductImage[]; className?: string }) {
  const { photo } = copy;
  if (!images.some(({ slug, view }) => productPhoto(slug, view))) return null;
  return <p className={`photo-note ${className}`.trim()}>{photo.products}</p>;
}
