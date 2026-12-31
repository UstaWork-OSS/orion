'use client';

import { useState, type FormEvent } from 'react';
import { useCopy } from '@/components/LangProvider';

/** Checks the address and says plainly that sign-up is not open: nothing is sent. */
export function Newsletter() {
  const { home } = useCopy();
  const [result, setResult] = useState<'emailInvalid' | 'newsClosed' | null>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem('email');
    const valid = input instanceof HTMLInputElement && input.value.trim() !== '' && input.validity.valid;
    if (!valid && input instanceof HTMLInputElement) input.focus();
    setResult(valid ? 'newsClosed' : 'emailInvalid');
  }
  return (
    <form className="home-news" noValidate onSubmit={submit}>
      <label className="visually-hidden" htmlFor="home-email">{home.email}</label>
      <input className="input" id="home-email" name="email" type="email" autoComplete="email" placeholder={home.emailHint} aria-describedby="home-news-msg" aria-invalid={result === 'emailInvalid' || undefined} />
      <button className="btn btn-primary" type="submit">{home.subscribe}</button>
      <p className="small" id="home-news-msg" role="status">{result ? home[result] : ''}</p>
    </form>
  );
}
