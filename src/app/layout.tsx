import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { CartProvider } from '@/components/CartProvider';
import { DemoBanner } from '@/components/DemoBanner';
import { LangProvider } from '@/components/LangProvider';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { StoreProvider } from '@/components/StoreProvider';
import { ToastProvider } from '@/components/ToastProvider';
import { copyFor } from '@/lib/copy';
import { getLang } from '@/lib/request-lang';
import './globals.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,500..900&family=Figtree:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap';

export async function generateMetadata(): Promise<Metadata> {
  const { product } = copyFor(await getLang());
  return {
    title: { default: product.title, template: `%s · ${product.name}` },
    description: product.purpose,
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await getLang();
  const copy = copyFor(lang);
  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <LangProvider lang={lang}>
          <a className="skip-link" href="#main">
            {copy.nav.skip}
          </a>
          <ToastProvider>
            <StoreProvider>
              <CartProvider>
                <DemoBanner />
                <SiteHeader copy={copy} />
                {children}
                <SiteFooter copy={copy} />
              </CartProvider>
            </StoreProvider>
          </ToastProvider>
        </LangProvider>
      </body>
    </html>
  );
}
