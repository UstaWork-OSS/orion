import { describe, expect, it } from 'vitest';
import { chooseColor, findVariant, firstChoice, hasColor, hasSize } from '@/components/catalogue/product-options';

const option = (colorKey: string | null, sizeKey: string | null, available: number) => ({ colorKey, sizeKey, available });
const VARIANTS = [option('sand', 's', 0), option('sand', 'm', 3), option('clay', 's', 2), option('clay', 'm', 0), option('ink', 's', 0)];

describe('product options', () => {
  it('open on the first variant that can be bought', () => {
    expect(firstChoice(VARIANTS)).toEqual({ color: 'sand', size: 'm' });
    expect(firstChoice([option('ink', 's', 0)])).toEqual({ color: 'ink', size: 's' });
    expect(firstChoice([])).toEqual({ color: null, size: null });
  });

  it('close what cannot be bought', () => {
    expect(['sand', 'clay', 'ink'].map((color) => hasColor(VARIANTS, color))).toEqual([true, true, false]);
    expect(['s', 'm', 'l'].map((size) => hasSize(VARIANTS, 'sand', size))).toEqual([false, true, false]);
  });

  it('keep the size with a new colour, or move to one that can be bought', () => {
    expect(chooseColor(VARIANTS, { color: 'sand', size: 'm' }, 'clay')).toEqual({ color: 'clay', size: 's' });
    expect(chooseColor([...VARIANTS, option('oat', 'm', 1)], { color: 'sand', size: 'm' }, 'oat')).toEqual({ color: 'oat', size: 'm' });
  });

  it('find a variant of a product without options', () => {
    const only = option(null, null, 4);
    expect(findVariant([only], firstChoice([only]))).toBe(only);
  });
});
