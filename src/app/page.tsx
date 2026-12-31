import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/Photo';
import { StoreText } from '@/components/StoreText';
import type { CategorySlug, DemoProductSlug } from '@/lib/contract';
import { copyFor } from '@/lib/copy';
import { HOME_PHOTO, productPhoto } from '@/lib/images';
import { getLang } from '@/lib/request-lang';
import { BestSellers } from './_components/BestSellers';
import { CollectionLinks } from './_components/CollectionLinks';
import { Newsletter } from './_components/Newsletter';

/** The rooms, each with the product whose room view stands for it. */
const ROOMS: { room: CategorySlug; slug: DemoProductSlug }[] = [
  { room: 'kitchen', slug: 'stoneware-dinner-plate' },
  { room: 'textiles', slug: 'wool-throw' },
  { room: 'lighting', slug: 'brass-table-lamp' },
  { room: 'decor', slug: 'ceramic-vase' },
];

export default async function HomePage() {
  const copy = copyFor(await getLang());
  const { categories, home, photo } = copy;
  const features = [
    { icon: 'truck', title: home.delivery, body: home.shipBody, fallback: home.shipFallback },
    { icon: 'returns', title: home.returns, body: home.returnsBody, fallback: undefined },
    { icon: 'tag', title: home.vatTitle, body: home.vatBody, fallback: undefined },
  ] as const;
  return (
    <main id="main">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="announce"><b>{home.announceTag}</b> {home.announce}</span>
            <h1 className="display">{home.titleStart} <em>{home.titleMark}</em> {home.titleEnd}</h1>
            <p className="lead">{home.lead}</p>
            <div className="cluster">
              <Link className="btn btn-primary btn-lg" href="/shop">{home.shopNow}</Link>
              <Link className="btn btn-secondary btn-lg" href="/shop/kitchen">{categories.kitchenLong}</Link>
            </div>
            <div className="hero-note">
              <span><Icon name="truck" /><StoreText text={home.freeOver} fallback={home.delivery} /></span>
              <span><Icon name="returns" />{home.returns}</span>
            </div>
          </div>
          <div className="window home-slice">
            <Photo src={HOME_PHOTO} alt={home.trayAlt} priority />
            <div className="stack">
              <h2>{home.sliceTitle}</h2>
              <p className="muted">{home.sliceBody}</p>
              <Link className="btn btn-primary" href="/shop/kitchen">{home.shopNow}</Link>
              <p className="photo-note">{photo.illustrative}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <figure className="home-photo">
            <Photo src={HOME_PHOTO} alt={home.trayAlt} />
            <figcaption className="photo-note">{photo.illustrative}</figcaption>
          </figure>
        </div>
      </section>

      <section className="section" aria-labelledby="home-col-h">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">{home.collections}</p>
            <h2 className="section-title" id="home-col-h">{home.byRoom}</h2>
          </div>
          <div className="grid-4">
            {ROOMS.map(({ room, slug }) => (
              <Link key={room} className="home-col" href={`/shop/${room}`}>
                <Photo src={productPhoto(slug, 'room')} alt={photo[room]} />
                <h3>{room === 'kitchen' ? categories.kitchenLong : categories[room]}</h3>
              </Link>
            ))}
          </div>
          <CollectionLinks />
        </div>
      </section>

      <section className="section" aria-labelledby="home-best-h">
        <div className="container">
          <BestSellers />
        </div>
      </section>

      <section className="section section-alt">
        <div className="container feature-grid">
          {features.map(({ icon, title, body, fallback }) => (
            <div key={icon} className="feature">
              <span className="feature-icon"><Icon name={icon} size={22} /></span>
              <h2>{title}</h2>
              <p><StoreText text={body} fallback={fallback} /></p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div className="stack">
              <h2>{home.newsStart} <em>{home.newsMark}</em> {home.newsEnd}</h2>
              <p>{home.newsBody}</p>
            </div>
            <Newsletter />
          </div>
        </div>
      </section>
    </main>
  );
}
