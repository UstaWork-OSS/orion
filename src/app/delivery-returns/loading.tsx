'use client';

import { useCopy } from '@/components/LangProvider';

export default function Loading() {
  const copy = useCopy();
  return (
    <main id="main" className="container page stack" aria-busy="true">
      <p className="visually-hidden" role="status">{copy.loading}</p>
      <div className="skeleton" style={{ height: 48, width: '50%' }} />
      <div className="grid-2">
        <div className="skeleton" style={{ height: 180 }} />
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    </main>
  );
}
