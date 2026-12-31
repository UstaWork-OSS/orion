'use client';

import { useId, useState, type FormEvent } from 'react';
import { useCart } from '@/components/CartProvider';
import { useCopy } from '@/components/LangProvider';
import type { ApiErrorCode } from '@/lib/contract';
import { fill } from '@/lib/copy';

/** The one discount code of a bag: enter it, or see it and take it off. */
export function DiscountForm({ onChanged }: { onChanged?: () => void }) {
  const { apiErrors, discount } = useCopy();
  const { applyCode, cart, removeCode } = useCart();
  const id = useId();
  const [problem, setProblem] = useState<ApiErrorCode | null>(null);
  const [sending, setSending] = useState(false);

  async function settle(change: Promise<ApiErrorCode | null>) {
    setSending(true);
    const code = await change;
    setSending(false);
    setProblem(code);
    if (!code) onChanged?.();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const code = String(new FormData(event.currentTarget).get('code') ?? '').trim();
    if (code) void settle(applyCode(code));
    else setProblem('discount_invalid');
  }

  const applied = cart?.discount;
  return (
    <div className="field">
      {cart?.removedDiscountCode ? (
        <p className="callout callout-warning small" role="status">{fill(discount.dropped, { code: cart.removedDiscountCode })}</p>
      ) : null}
      {applied ? (
        <div className="spread">
          <span className="code">{applied.code}</span>
          <button type="button" className="link-button" disabled={sending} onClick={() => void settle(removeCode())}>{discount.remove}</button>
        </div>
      ) : (
        <form className="field" noValidate onSubmit={submit}>
          <label className="label" htmlFor={id}>{discount.label}</label>
          <div className="code-row">
            <input className="input" id={id} name="code" maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-error` : undefined} />
            <button className="btn btn-secondary" type="submit" disabled={sending}>{discount.apply}</button>
          </div>
        </form>
      )}
      {problem ? <p className="field-error" id={`${id}-error`} role="alert">{apiErrors[problem]}</p> : null}
    </div>
  );
}
