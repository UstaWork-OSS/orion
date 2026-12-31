import type { DemoProductSlug, ImageView } from '@/lib/contract';

/** The photo of the home page, from the approved design. */
export const HOME_PHOTO = '/images/design/b2718826-illustrative-oak-tray.jpg';

type Views = Record<ImageView, string>;

function views(slug: DemoProductSlug): Views {
  const file = (view: ImageView) => `/images/products/${slug}-${view}.svg`;
  return { main: file('main'), detail: file('detail'), room: file('room') };
}

/** The illustrative pictures in the repository, by product slug and view. */
const PRODUCT_PHOTOS: Record<string, Views> = {
  'speckled-mug': views('speckled-mug'),
  'stoneware-dinner-plate': views('stoneware-dinner-plate'),
  'serving-bowl': views('serving-bowl'),
  'olive-wood-board': views('olive-wood-board'),
  'glass-carafe': views('glass-carafe'),
  'linen-tablecloth': views('linen-tablecloth'),
  'linen-napkin-set': views('linen-napkin-set'),
  'wool-throw': views('wool-throw'),
  'linen-cushion-cover': views('linen-cushion-cover'),
  'waffle-towel': views('waffle-towel'),
  'brass-table-lamp': views('brass-table-lamp'),
  'glass-pendant-light': views('glass-pendant-light'),
  'brass-candle-holder': views('brass-candle-holder'),
  'ceramic-vase': views('ceramic-vase'),
  'round-wall-mirror': views('round-wall-mirror'),
  'scented-candle': views('scented-candle'),
} satisfies Record<DemoProductSlug, Views>;

/** The file of a product photo, or null when there is none to show. */
export function productPhoto(slug: string, view: ImageView): string | null {
  return Object.hasOwn(PRODUCT_PHOTOS, slug) ? PRODUCT_PHOTOS[slug][view] : null;
}
