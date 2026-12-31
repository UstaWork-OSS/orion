import Link from 'next/link';
import { copy } from '@/lib/copy';

export default function NotFound() {
  const { notFound } = copy;
  return (
    <main id="main" className="container page">
      <section className="empty-state" aria-labelledby="not-found-title">
        <h1 id="not-found-title">{notFound.title}</h1>
        <p>{notFound.body}</p>
        <Link className="btn btn-primary" href="/">
          {notFound.action}
        </Link>
      </section>
    </main>
  );
}
