'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BagLine } from '@/components/BagLine';
import { useCart } from '@/components/CartProvider';
import { DiscountForm } from '@/components/DiscountForm';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { useCopy, useLang } from '@/components/LangProvider';
import { TotalsList } from '@/components/TotalsList';
import type { ApiErrorCode, Cart } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { formatMoney } from '@/lib/money';

function FreeShipping({ cart }: { cart: Cart }) {
  const { bag } = useCopy();
  const lang = useLang();
  const { freeShippingFromKurus: from, untilFreeShippingKurus: left } = cart;
  const reached = from > 0 ? Math.min(100, Math.max(0, ((from - left) / from) * 100)) : 100;
  return (
    <div className="field">
      <p className="small" role="status">{left > 0 ? fill(bag.untilFree, { amount: formatMoney(left, lang) }) : bag.freeReached}</p>
      <div className="meter" aria-hidden="true"><span style={{ width: `${reached}%` }} /></div>
    </div>
  );
}

/**
 * The bag button and its slide-over. A modal <dialog> keeps the focus inside,
 * closes on Escape and gives the focus back to what opened it.
 */
export function Bag() {
  const { apiErrors, bag, error, loading } = useCopy();
  const { busy, cart, closeBag, failed, isOpen, openBag, refresh, remove, setQuantity } = useCart();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [problem, setProblem] = useState<ApiErrorCode | null>(null);

  useEffect(() => {
    if (isOpen && !dialog.current?.open) dialog.current?.showModal();
    if (!isOpen && dialog.current?.open) dialog.current.close();
  }, [isOpen]);

  // The control that was used may be gone, so the focus moves to the title.
  const focusHeading = () => heading.current?.focus();
  async function removeLine(variantId: string) {
    const code = await remove(variantId);
    setProblem(code);
    if (!code) focusHeading();
  }

  const hasLines = cart !== null && cart.lines.length > 0;
  return (
    <>
      <button className="btn btn-primary btn-sm" type="button" aria-haspopup="dialog" onClick={openBag}>
        <Icon name="bag" />
        <span className="bag-word">{bag.open}</span> <span className="num">{cart?.itemCount ?? 0}</span>
      </button>
      <dialog ref={dialog} className="drawer" aria-labelledby="bag-title" onClose={closeBag} onClick={(event) => event.target === event.currentTarget && closeBag()}>
        <div className="drawer-header">
          <h2 id="bag-title" ref={heading} tabIndex={-1}>{bag.title}</h2>
          <button className="btn btn-ghost btn-icon" type="button" aria-label={bag.close} onClick={closeBag}>
            <Icon name="close" />
          </button>
        </div>
        <div className="drawer-body" aria-busy={busy}>
          {problem ? <p className="callout callout-negative" role="alert">{apiErrors[problem]}</p> : null}
          {cart === null && !failed ? (
            <>
              <p className="visually-hidden" role="status">{loading}</p>
              {[0, 1, 2].map((item) => <div key={item} className="skeleton" style={{ height: 80 }} />)}
            </>
          ) : null}
          {failed ? (
            <div className="callout callout-negative spread" role="alert">
              <span>{bag.failed}</span>
              <button className="btn btn-secondary btn-sm" type="button" disabled={busy} onClick={() => void refresh()}>{error.retry}</button>
            </div>
          ) : null}
          {cart && !hasLines ? (
            <EmptyState
              title={bag.emptyTitle}
              body={bag.emptyBody}
              action={<Link className="btn btn-primary" href="/shop" onClick={closeBag}>{bag.browse}</Link>}
            />
          ) : null}
          {hasLines ? (
            <>
              <FreeShipping cart={cart} />
              <ul className="bag-lines">
                {cart.lines.map((line) => (
                  <BagLine
                    key={line.variantId}
                    line={line}
                    onQuantity={async (quantity) => setProblem(await setQuantity(line.variantId, quantity))}
                    onRemove={() => void removeLine(line.variantId)}
                    onLeave={closeBag}
                  />
                ))}
              </ul>
              <DiscountForm onChanged={focusHeading} />
            </>
          ) : null}
        </div>
        {hasLines ? (
          <div className="drawer-footer">
            <TotalsList totals={cart.totals} discountCode={cart.discount?.code} />
            {cart.canCheckout ? (
              <Link className="btn btn-primary btn-lg btn-block" href="/checkout" onClick={closeBag}>{bag.checkout}</Link>
            ) : (
              <>
                <p className="field-error" id="bag-blocked">{bag.blocked}</p>
                <button className="btn btn-primary btn-lg btn-block" type="button" disabled aria-describedby="bag-blocked">{bag.checkout}</button>
              </>
            )}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
