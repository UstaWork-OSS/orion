'use client';

import { useCopy } from '@/components/LangProvider';
import { useStore } from '@/components/StoreProvider';

/** The store's phone, email and address; marked as examples in the demo. */
export function StoreContact() {
  const { footer, loading } = useCopy();
  const { store, failed } = useStore();
  if (!store) return <p>{failed ? footer.noContact : loading}</p>;
  const details = [
    { text: store.phone, href: `tel:${store.phone.replace(/[^+\d]/g, '')}` },
    { text: store.email, href: `mailto:${store.email}` },
    { text: store.address, href: null },
  ].filter(({ text }) => text !== '');
  if (details.length === 0) return <p>{footer.noContact}</p>;
  return details.map(({ text, href }) => {
    if (store.isDemo) return <p key={text}>{text} <span className="example-tag">{footer.example}</span></p>;
    return href ? <a key={text} href={href}>{text}</a> : <p key={text}>{text}</p>;
  });
}
