'use client';

import { Field } from '@/components/Field';
import { useCopy } from '@/components/LangProvider';
import type { DetailName, FieldProblems } from '@/components/order/checkout-form';

/** Who the order is for and where it goes. */
export function AddressFields({ problems }: { problems: FieldProblems }) {
  const { checkout, fieldErrors } = useCopy();
  const invalid: Partial<Record<DetailName, string>> = {
    email: checkout.emailInvalid,
    phone: checkout.phoneInvalid,
    postalCode: checkout.postalCodeInvalid,
  };
  const field = (name: DetailName) => {
    const problem = problems[name];
    const own = problem === 'invalid' ? invalid[name] : undefined;
    return { name, label: checkout[name], error: problem ? (own ?? fieldErrors[problem]) : undefined, 'aria-required': true };
  };
  return (
    <>
      <section className="card" aria-labelledby="checkout-contact">
        <div className="card-header">
          <h2 className="card-title" id="checkout-contact">{checkout.contact}</h2>
          <span className="small muted">{checkout.guest}</span>
        </div>
        <div className="card-body grid-2">
          <Field {...field('email')} type="email" autoComplete="email" placeholder={checkout.emailHint} />
          <Field {...field('phone')} type="tel" autoComplete="tel" placeholder={checkout.phoneHint} />
        </div>
      </section>
      <section className="card" aria-labelledby="checkout-address">
        <div className="card-header"><h2 className="card-title" id="checkout-address">{checkout.address}</h2></div>
        <div className="card-body stack">
          <Field {...field('fullName')} autoComplete="name" />
          <Field {...field('addressLine')} autoComplete="street-address" placeholder={checkout.addressLineHint} />
          <div className="checkout-3">
            <Field {...field('district')} autoComplete="address-level2" />
            <Field {...field('city')} autoComplete="address-level1" />
            <Field {...field('postalCode')} autoComplete="postal-code" inputMode="numeric" placeholder={checkout.postalCodeHint} />
          </div>
        </div>
      </section>
    </>
  );
}
