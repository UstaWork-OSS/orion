'use client';

import { useCopy } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';
import { StoreText } from '@/components/StoreText';

/** The line above the header: VAT always, the demo notice while it applies. */
export function DemoBanner() {
  const { header } = useCopy();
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
