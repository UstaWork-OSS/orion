'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useCart } from '@/components/CartProvider';
import { Icon } from '@/components/Icon';
import { useCopy, useLang } from '@/components/LangProvider';
import { checkDetails, DETAIL_NAMES, newIdempotencyKey, readDetails, type FieldProblems } from '@/components/order/checkout-form';
import { OrderLines } from '@/components/order/OrderLines';
import { TotalsList } from '@/components/TotalsList';
import type { ApiErrorCode, Cart, PaymentMethod } from '@/lib/contract';
import { fill } from '@/lib/copy';
import { formatMoney } from '@/lib/money';
import { storefront, toFailure } from '@/lib/storefront-client';
import { AddressFields } from './AddressFields';
import { CheckoutSteps } from './CheckoutSteps';

/** After these the order may exist although no code came back. */
const UNSURE: ApiErrorCode[] = ['server_error', 'rate_limited', 'idempotency_conflict'];

function focusFirst(form: HTMLFormElement, names: string[]) {
  const first = [...DETAIL_NAMES, 'terms'].find((name) => names.includes(name));
  const input = first ? form.elements.namedItem(first) : null;
  if (input instanceof HTMLInputElement) input.focus();
}

export function CheckoutScreen() {
  const lang = useLang();
  const router = useRouter();
  const { apiErrors, bag, checkout, discount, error, footer, loading, totals } = useCopy();
  const { cart: liveCart, failed, openBag, refresh, replaceCart } = useCart();
  const key = useRef<string | null>(null);
  const inFlight = useRef(false);
  const notice = useRef<HTMLParagraphElement>(null);
  const [sentCart, setSentCart] = useState<Cart | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<ApiErrorCode | 'fields' | null>(null);
  const [fields, setFields] = useState<FieldProblems>({});
  const [payment, setPayment] = useState<PaymentMethod>('cash_on_delivery');

  useEffect(() => {
    if (problem && problem !== 'fields') notice.current?.focus();
  }, [problem]);

  // An order empties the bag. Until its code has arrived the sent bag stays
  // on the screen, so a retry repeats the same order.
  const cart = sentCart && liveCart?.lines.length === 0 ? sentCart : liveCart;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !cart) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const details = readDetails(data);
    const found = checkDetails(details);
    if (!data.has('terms')) found.terms = 'required';
    setFields(found);
    if (Object.keys(found).length > 0) {
      setProblem('fields');
      focusFirst(form, Object.keys(found));
      return;
    }
    inFlight.current = true;
    setProblem(null);
    setSending(true);
    setSentCart(cart);
    key.current ??= newIdempotencyKey();
    try {
      const { code } = await storefront.createOrder({
        ...details,
        idempotencyKey: key.current,
        expectedTotalKurus: cart.totals.totalKurus,
        lang,
        paymentMethod: payment,
      });
      // Stays in the sending state until the confirmation has opened.
      void refresh();
      router.push(`/order/${encodeURIComponent(code)}`);
    } catch (thrown) {
      const failure = toFailure(thrown);
      const wrong = Object.keys(failure.fields);
      inFlight.current = false;
      setSending(false);
      if (!UNSURE.includes(failure.code)) setSentCart(null);
      if (failure.cart) replaceCart(failure.cart);
      else if (failure.code !== 'invalid_input') void refresh();
      setFields(failure.fields);
      setProblem(wrong.length > 0 ? 'fields' : failure.code);
      focusFirst(form, wrong);
    }
  }

  function clearField(event: FormEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement)) return;
    const { name } = event.target;
    setFields((all) => (all[name] ? Object.fromEntries(Object.entries(all).filter(([key]) => key !== name)) : all));
  }

  const title = <h1>{checkout.title}</h1>;
  if (!cart) {
    return (
      <>
        {title}
        {failed ? (
          <div className="callout callout-negative spread" role="alert">
            <span>{bag.failed}</span>
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => void refresh()}>{error.retry}</button>
          </div>
        ) : (
          <div className="checkout-grid" aria-busy="true">
            <p className="visually-hidden" role="status">{loading}</p>
            <div className="skeleton" style={{ height: 480 }} />
            <div className="skeleton" style={{ height: 320 }} />
          </div>
        )}
      </>
    );
  }
  if (cart.lines.length === 0) {
    return (
      <>
        {title}
        <section className="empty-state" aria-labelledby="checkout-empty">
          <span className="empty-icon"><Icon name="bag" size={24} /></span>
          <h2 id="checkout-empty">{checkout.emptyTitle}</h2>
          <p>{checkout.emptyBody}</p>
          <Link className="btn btn-primary" href="/shop">{checkout.keepShopping}</Link>
        </section>
      </>
    );
  }

  const shipping = cart.totals.shippingKurus === 0 ? totals.free : formatMoney(cart.totals.shippingKurus, lang);
  const payments = [
    { value: 'cash_on_delivery', label: checkout.cash, hint: checkout.cashHint },
    { value: 'bank_transfer', label: checkout.bank, hint: checkout.bankHint },
  ] as const;
  return (
    <>
      <div className="stack">
        {title}
        <CheckoutSteps itemCount={cart.itemCount} />
      </div>
      {problem ? (
        <p className="callout callout-negative order-alert" role="alert" tabIndex={-1} ref={notice}>
          {problem === 'fields' ? checkout.checkFields : apiErrors[problem]}
        </p>
      ) : null}
      <div className="checkout-grid">
        <form className="stack" noValidate aria-label={checkout.title} onSubmit={(event) => void submit(event)} onChange={clearField}>
          <AddressFields problems={fields} />
          <section className="card" aria-labelledby="checkout-delivery">
            <div className="card-header"><h2 className="card-title" id="checkout-delivery">{checkout.delivery}</h2></div>
            <div className="card-body stack" role="radiogroup" aria-labelledby="checkout-delivery">
              <label className="checkout-option">
                <input type="radio" name="delivery" value="standard" defaultChecked />
                <span><b>{checkout.standard}</b><span className="caption">{checkout.standardHint}</span></span>
                <strong className="num">{shipping}</strong>
              </label>
            </div>
          </section>
          <section className="card" aria-labelledby="checkout-payment">
            <div className="card-header"><h2 className="card-title" id="checkout-payment">{checkout.payment}</h2></div>
            <div className="card-body stack" role="radiogroup" aria-labelledby="checkout-payment">
              {payments.map(({ value, label, hint }) => (
                <label key={value} className="checkout-option">
                  <input type="radio" name="paymentMethod" value={value} checked={payment === value} onChange={() => setPayment(value)} />
                  <span><b>{label}</b><span className="caption">{hint}</span></span>
                </label>
              ))}
              {payment === 'bank_transfer' ? <p className="callout callout-info">{checkout.bankNote}</p> : null}
            </div>
            <div className="card-footer stack">
              <label className="check">
                <input type="checkbox" name="terms" aria-required="true" aria-invalid={fields.terms ? true : undefined} aria-describedby={fields.terms ? 'checkout-terms-error' : undefined} />
                <span>{checkout.terms}</span>
              </label>
              {fields.terms ? <p className="field-error" id="checkout-terms-error">{checkout.termsRequired}</p> : null}
              <a className="small" href="/delivery-returns" target="_blank" rel="noopener">{footer.delivery}</a>
              <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={sending || !cart.canCheckout}>
                {sending ? checkout.sending : fill(checkout.submit, { amount: formatMoney(cart.totals.totalKurus, lang) })}
              </button>
            </div>
          </section>
        </form>
        <aside className="card checkout-summary" aria-labelledby="checkout-summary">
          <div className="card-header">
            <h2 className="card-title" id="checkout-summary">{checkout.summary}</h2>
            <button type="button" className="btn btn-ghost btn-sm" disabled={sending} onClick={openBag}>{checkout.edit}</button>
          </div>
          <div className="card-body stack">
            {cart.canCheckout ? null : <p className="callout callout-warning" role="status">{bag.blocked}</p>}
            {cart.removedDiscountCode ? <p className="callout callout-warning" role="status">{fill(discount.dropped, { code: cart.removedDiscountCode })}</p> : null}
            <OrderLines lines={cart.lines} />
            <TotalsList totals={cart.totals} discountCode={cart.discount?.code} />
          </div>
        </aside>
      </div>
    </>
  );
}
