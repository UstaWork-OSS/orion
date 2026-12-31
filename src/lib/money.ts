import type { Lang } from '@/lib/contract';

/** The VAT inside every listed price, shown where no store data is at hand. */
export const VAT_PERCENT = 20;

const LOCALES: Record<Lang, string> = { en: 'en-US', tr: 'tr-TR' };

/** Integer kuruş as lira: ₺1,250 in English, ₺1.250 in Turkish. */
export function formatMoney(kurus: number, lang: Lang): string {
  const digits = kurus % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(LOCALES[lang], {
    style: 'currency',
    currency: 'TRY',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(kurus / 100);
}
