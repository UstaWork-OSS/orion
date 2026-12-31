'use client';

import { useStore } from '@/components/StoreProvider';
import { StoreText } from '@/components/StoreText';
import { copy } from '@/lib/copy';

/** The line above the header: VAT always, the demo notice while it applies. */
export function DemoBanner() {
  const { header } = copy;
  const { store } = useStore();
  return (
    <aside className="demo-banner">
      <div className="container">
        {store?.isDemo ? <span>{header.demo}</span> : null}
        <span><StoreText text={header.vat} /></span>
      </div>
    </aside>
  );
}
