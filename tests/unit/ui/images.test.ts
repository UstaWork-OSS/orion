import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { DemoProductSlug, ImageView } from '@/lib/contract';
import { HOME_PHOTO, productPhoto } from '@/lib/images';

const VIEWS: ImageView[] = ['main', 'detail', 'room'];
const SLUGS: DemoProductSlug[] = [
  'speckled-mug', 'stoneware-dinner-plate', 'serving-bowl', 'olive-wood-board',
  'glass-carafe', 'linen-tablecloth', 'linen-napkin-set', 'wool-throw',
  'linen-cushion-cover', 'waffle-towel', 'brass-table-lamp', 'glass-pendant-light',
  'brass-candle-holder', 'ceramic-vase', 'round-wall-mirror', 'scented-candle',
];

const onDisk = (path: string) => join(process.cwd(), 'public', path);

describe('product photos', () => {
  it.each(SLUGS)('%s has a picture of its own for every view', (slug) => {
    const pictures = VIEWS.map((view) => readFileSync(onDisk(productPhoto(slug, view) ?? 'missing'), 'utf8'));
    for (const picture of pictures) expect(picture).toMatch(/^<svg [^>]*viewBox="0 0 1200 1500"/);
    expect(new Set(pictures).size).toBe(VIEWS.length);
  });

  it('has the photo of the home page', () => {
    expect(existsSync(onDisk(HOME_PHOTO))).toBe(true);
  });

  it('knows no picture for a product it does not have', () => {
    expect(productPhoto('new-product', 'main')).toBeNull();
    expect(productPhoto('constructor', 'main')).toBeNull();
  });
});
