import { Bag } from '@/components/Bag';
import { Brand } from '@/components/Brand';
import { Icon } from '@/components/Icon';
import { SiteNav } from '@/components/SiteNav';
import { copy } from '@/lib/copy';

export function SiteHeader() {
  return (
    <>
      <header className="site-header">
        <div className="container">
          <Brand />
          <SiteNav />
          <div className="cluster">
            <form className="header-search" role="search" action="/shop">
              <label className="search">
                <Icon name="search" />
                <input className="input" type="search" name="q" maxLength={80} placeholder={copy.header.searchHint} aria-label={copy.header.search} />
              </label>
            </form>
            <Bag />
          </div>
        </div>
      </header>
      <SiteNav mobile />
    </>
  );
}
