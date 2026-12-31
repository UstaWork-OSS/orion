'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { useCopy } from '@/components/LangProvider';
import { isEmail, readText, type FieldProblems } from '@/components/order/checkout-form';
import type { ApiErrorCode, TrackingResult } from '@/lib/contract';
import { storefront, toFailure } from '@/lib/storefront-client';
import { TrackedOrder } from './TrackedOrder';

function focusFirst(form: HTMLFormElement, problems: FieldProblems) {
  const first = ['code', 'email'].find((name) => problems[name]);
  const input = first ? form.elements.namedItem(first) : null;
  if (input instanceof HTMLInputElement) input.focus();
}

export function TrackingScreen({ initialCode }: { initialCode: string }) {
  const { apiErrors, checkout, fieldErrors, tracking } = useCopy();
  const inFlight = useRef(false);
  const [sending, setSending] = useState(false);
  const [fields, setFields] = useState<FieldProblems>({});
  const [problem, setProblem] = useState<ApiErrorCode | null>(null);
  const [result, setResult] = useState<TrackingResult | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const code = readText(data, 'code').toUpperCase();
    const email = readText(data, 'email');
    const found: FieldProblems = {};
    if (!code) found.code = 'required';
    if (!email) found.email = 'required';
    else if (!isEmail(email)) found.email = 'invalid';
    setFields(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return focusFirst(form, found);
    inFlight.current = true;
    setSending(true);
    setResult(null);
    try {
      setResult(await storefront.track({ code, email }));
    } catch (thrown) {
      const failure = toFailure(thrown);
      setFields(failure.fields);
      setProblem(failure.code);
      focusFirst(form, failure.fields);
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  const emailError = fields.email === 'invalid' ? checkout.emailInvalid : fields.email && fieldErrors[fields.email];
  return (
    <div className="tracking-grid">
      <div className="stack">
        <p className="eyebrow">{tracking.eyebrow}</p>
        <h1>{tracking.heading}</h1>
        <p className="muted">{tracking.intro}</p>
        <form className="card" noValidate aria-label={tracking.title} onSubmit={(event) => void submit(event)}>
          <div className="card-body stack">
            {problem ? (
              <p className="callout callout-negative" role="alert">{problem === 'not_found' ? tracking.notFound : apiErrors[problem]}</p>
            ) : null}
            <Field label={tracking.code} name="code" className="input mono" defaultValue={initialCode} error={fields.code && fieldErrors[fields.code]} maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={tracking.codeHint} aria-required />
            <Field label={tracking.email} name="email" type="email" error={emailError} autoComplete="email" placeholder={checkout.emailHint} aria-required />
            <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={sending}>{sending ? tracking.sending : tracking.submit}</button>
          </div>
        </form>
      </div>
      {result ? <TrackedOrder order={result} /> : null}
      {!result && sending ? (
        <div aria-busy="true">
          <p className="visually-hidden" role="status">{tracking.sending}</p>
          <div className="skeleton" style={{ height: 360 }} />
        </div>
      ) : null}
      {!result && !sending ? (
        <section className="empty-state" aria-labelledby="tracking-waiting">
          <span className="empty-icon"><Icon name="truck" size={24} /></span>
          <h2 id="tracking-waiting">{tracking.waitingTitle}</h2>
          <p>{tracking.waitingBody}</p>
        </section>
      ) : null}
    </div>
  );
}
