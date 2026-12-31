'use client';

import { useEffect, useId, useRef, useState, type FocusEvent } from 'react';
import { readPrice } from '@/components/catalogue/shop-query';
import { useCopy } from '@/components/LangProvider';

type Range = { min: number | null; max: number | null };

/** A price range, taken over on Enter or when the focus leaves both fields. */
export function PriceFilter({ min, max, onChange }: Range & { onChange: (range: Range) => void }) {
  const { shop } = useCopy();
  const id = useId();
  const minInput = useRef<HTMLInputElement>(null);
  const maxInput = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<'priceInvalid' | 'priceOrder' | null>(null);

  // The address may change without this form: a cleared filter, the back button.
  useEffect(() => {
    if (minInput.current) minInput.current.value = min === null ? '' : String(min);
    if (maxInput.current) maxInput.current.value = max === null ? '' : String(max);
  }, [min, max]);

  function apply() {
    const typed = [minInput.current?.value ?? '', maxInput.current?.value ?? ''];
    const [from, upTo] = typed.map(readPrice);
    if (typed.some((text) => text.trim() !== '' && readPrice(text) === null)) return setProblem('priceInvalid');
    if (from !== null && upTo !== null && from > upTo) return setProblem('priceOrder');
    setProblem(null);
    if (from !== min || upTo !== max) onChange({ min: from, max: upTo });
  }

  function leave(event: FocusEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) apply();
  }

  const shared = {
    className: 'input num',
    inputMode: 'numeric',
    autoComplete: 'off',
    'aria-invalid': problem ? true : undefined,
    'aria-describedby': problem ? id : undefined,
  } as const;
  return (
    <form
      className="stack shop-group"
      noValidate
      onBlur={leave}
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
    >
      <h3 className="shop-group-title">{shop.price}</h3>
      <div className="shop-range">
        <div className="affix"><span aria-hidden="true">₺</span><input {...shared} ref={minInput} aria-label={shop.minimum} placeholder="0" /></div>
        <span className="muted">{shop.to}</span>
        <div className="affix"><span aria-hidden="true">₺</span><input {...shared} ref={maxInput} aria-label={shop.maximum} placeholder="6000" /></div>
      </div>
      {problem ? <p className="field-error" id={id} role="alert">{shop[problem]}</p> : null}
      {/* Lets Enter send a form of two fields. */}
      <button type="submit" hidden />
    </form>
  );
}
