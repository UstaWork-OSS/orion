'use client';

import { ErrorState } from '@/components/ErrorState';
import './globals.css';

// When the layout itself fails, this replaces the whole document.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main id="main" className="container page">
          <ErrorState onRetry={reset} />
        </main>
      </body>
    </html>
  );
}
