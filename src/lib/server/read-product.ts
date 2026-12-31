import { cache } from 'react';
import type { ProductDetail } from '@/lib/contract';
import { getProduct } from './catalogue';

/**
 * The product as a page renders it, read once per request. 'missing' means
 * there is no such product to show; null means the database gave no answer,
 * and the page then loads the product in the browser.
 */
export const readProduct = cache(async (slug: string): Promise<ProductDetail | 'missing' | null> => {
  try {
    return (await getProduct(slug)) ?? 'missing';
  } catch (error) {
    // The kind of failure only, as the API routes log it.
    const { name, code } = error as { name?: string; code?: string };
    console.error('product page: read failed', name ?? '', code ?? '');
    return null;
  }
});
