'use client';

import { useId } from 'react';

type Item = { key: string; label: string; hex?: string; available: boolean };
type Props = { title: string; items: Item[]; chosen: string | null; onChoose: (key: string) => void };

/** One choice, such as the size. What cannot be bought cannot be chosen. */
export function ProductOptions({ title, items, chosen, onChoose }: Props) {
  const id = useId();
  if (items.length === 0) return null;
  return (
    <div className="field">
      <p className="label" id={id}>
        {title}: <span className="muted">{items.find(({ key }) => key === chosen)?.label}</span>
      </p>
      <div className="cluster product-options" role="group" aria-labelledby={id}>
        {items.map(({ key, label, hex, available }) => (
          <button key={key} type="button" className="chip" aria-pressed={key === chosen} disabled={!available} onClick={() => onChoose(key)}>
            {hex ? <i style={{ backgroundColor: hex }} /> : null}
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
