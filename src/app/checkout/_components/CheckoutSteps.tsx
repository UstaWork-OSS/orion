'use client';

import { useCopy } from '@/components/LangProvider';
import { fill } from '@/lib/copy';

export function CheckoutSteps({ itemCount }: { itemCount: number }) {
  const { checkout } = useCopy();
  return (
    <ol className="steps checkout-steps">
      <li className="step">
        <strong>{checkout.bagStep}</strong>
        <p>{itemCount === 1 ? checkout.oneItem : fill(checkout.items, { count: itemCount })}</p>
      </li>
      <li className="step" aria-current="step">
        <strong>{checkout.detailsStep}</strong>
        <p>{checkout.detailsHint}</p>
      </li>
      <li className="step">
        <strong>{checkout.confirmStep}</strong>
        <p>{checkout.confirmHint}</p>
      </li>
    </ol>
  );
}
