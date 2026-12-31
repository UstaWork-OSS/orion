import Link from 'next/link';
import { Brand } from '@/components/Brand';
import { StoreContact } from '@/components/StoreContact';
import { StoreText } from '@/components/StoreText';
import type { Copy } from '@/lib/copy';

export function SiteFooter({ copy }: { copy: Copy }) {
  const { categories, footer, nav } = copy;
  return (
    <footer className="site-footer">
      <div className="container stack">
        <div className="footer-grid">
          <div className="stack">
            <Brand />
            <p>{copy.product.purpose}</p>
          </div>
          <div>
            <h2>{nav.shop}</h2>
            <Link href="/shop/kitchen">{categories.kitchenLong}</Link>
            <Link href="/shop/textiles">{categories.textiles}</Link>
            <Link href="/shop/lighting">{categories.lighting}</Link>
            <Link href="/shop/decor">{categories.decor}</Link>
          </div>
          <div>
            <h2>{footer.help}</h2>
            <Link href="/tracking">{nav.track}</Link>
            <Link href="/delivery-returns">{footer.delivery}</Link>
            <Link href="/checkout">{footer.checkout}</Link>
          </div>
          <div>
            <h2>{footer.contact}</h2>
            <StoreContact />
          </div>
        </div>
        <div className="spread caption">
          <span>© {new Date().getFullYear()} {copy.product.name}</span>
          <span><StoreText text={footer.note} /></span>
        </div>
      </div>
    </footer>
  );
}
