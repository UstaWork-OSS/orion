/** The VAT inside every listed price, shown where no store data is at hand. */
export const VAT_PERCENT = 20;

/** Integer US cents as dollars: $48 for whole dollars, $48.50 otherwise. */
export function formatMoney(cents: number): string {
  const digits = cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(cents / 100);
}
