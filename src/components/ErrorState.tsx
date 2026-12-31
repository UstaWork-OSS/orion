'use client';

import Link from 'next/link';
import { useCopy } from '@/components/LangProvider';

type Props = {
  title?: string;
  body?: string;
  /** Offered as a "try again" button when given. */
  onRetry?: () => void;
};

/** What a screen shows when it could not be shown. */
export function ErrorState({ title, body, onRetry }: Props) {
  const { error } = useCopy();
  return (
    <section className="empty-state" role="alert" aria-labelledby="error-state-title">
      <h1 id="error-state-title">{title ?? error.title}</h1>
      <p>{body ?? error.body}</p>
      <div className="cluster">
        {onRetry ? (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            {error.retry}
          </button>
        ) : null}
        <Link className="btn btn-secondary" href="/">
          {error.home}
        </Link>
      </div>
    </section>
  );
}
