import type { Variant } from '@/lib/contract';

/** The most of one variant the API takes. */
export const MAX_QUANTITY = 20;

/** The chosen options; null where the product has no such option. */
export type Choice = { color: string | null; size: string | null };

type Option = Pick<Variant, 'colorKey' | 'sizeKey' | 'available'>;

const toChoice = (variant: Option | undefined): Choice => ({
  color: variant?.colorKey ?? null,
  size: variant?.sizeKey ?? null,
});

/** What is chosen when the page opens: the first variant that can be bought. */
export function firstChoice(variants: readonly Option[]): Choice {
  return toChoice(variants.find(({ available }) => available > 0) ?? variants[0]);
}

export function findVariant<T extends Option>(variants: readonly T[], { color, size }: Choice): T | undefined {
  return variants.find((variant) => variant.colorKey === color && variant.sizeKey === size);
}

/** A colour can be chosen when any size of it can be bought. */
export function hasColor(variants: readonly Option[], color: string): boolean {
  return variants.some(({ available, colorKey }) => colorKey === color && available > 0);
}

/** A size can be chosen when it can be bought in the chosen colour. */
export function hasSize(variants: readonly Option[], color: string | null, size: string): boolean {
  return (findVariant(variants, { color, size })?.available ?? 0) > 0;
}

/** Another colour in the same size, or in the first size it can be bought in. */
export function chooseColor(variants: readonly Option[], choice: Choice, color: string): Choice {
  const same = { ...choice, color };
  if ((findVariant(variants, same)?.available ?? 0) > 0) return same;
  return firstChoice(variants.filter(({ colorKey }) => colorKey === color));
}
