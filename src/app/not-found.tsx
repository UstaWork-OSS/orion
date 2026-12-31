import Link from 'next/link';
import { copyFor } from '@/lib/copy';
import { getLang } from '@/lib/request-lang';

export default async function NotFound() {
  const { notFound } = copyFor(await getLang());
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
