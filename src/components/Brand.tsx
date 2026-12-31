import Link from 'next/link';
import { copy } from '@/lib/copy';

export function Brand() {
  return (
    <Link className="brand" href="/">
      <span className="brand-mark" aria-hidden="true">{copy.product.name.split(' ').at(-1)?.charAt(0)}</span>
      {copy.product.name}
    </Link>
  );
}
