import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { CartProvider } from '@/components/CartProvider';
import { DemoBanner } from '@/components/DemoBanner';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { StoreProvider } from '@/components/StoreProvider';
import { ToastProvider } from '@/components/ToastProvider';
import { copy } from '@/lib/copy';
import './globals.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,500..900&family=Figtree:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap';

export const metadata: Metadata = {
  title: { default: copy.product.title, template: `%s · ${copy.product.name}` },
  description: copy.product.purpose,
};

// Pages built ahead of time are renewed daily, so the footer's year stays right.
export const revalidate = 86400;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          {copy.nav.skip}
        </a>
        <ToastProvider>
          <StoreProvider>
            <CartProvider>
              <DemoBanner />
              <SiteHeader />
              {children}
              <SiteFooter />
            </CartProvider>
          </StoreProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
