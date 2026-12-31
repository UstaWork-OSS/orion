import type { Pool, PoolClient } from 'pg';
import type { BankTransferDetails } from '@/lib/contract';
import type { ShippingRules } from './pricing';

/** The pool, or the client of an open transaction. */
export type Queryable = Pool | PoolClient;

export type ShopRules = ShippingRules & { lowStockThreshold: number };

/** The prices and thresholds carts and orders are worked out with. */
export async function readShopRules(on: Queryable): Promise<ShopRules> {
  const { rows } = await on.query<ShopRules>(
    `SELECT shipping_kurus AS "shippingKurus", free_shipping_from_kurus AS "freeShippingFromKurus",
            vat_percent AS "vatPercent", low_stock_threshold AS "lowStockThreshold"
     FROM settings`,
  );
  if (!rows[0]) throw new Error('The shop has no settings');
  return rows[0];
}

export async function readBankDetails(on: Queryable, reference: string): Promise<BankTransferDetails> {
  const { rows } = await on.query<Omit<BankTransferDetails, 'reference'>>(
    `SELECT bank_name AS "bankName", bank_account_holder AS "accountHolder", bank_iban AS iban,
            bank_is_example AS "isExample"
     FROM settings`,
  );
  if (!rows[0]) throw new Error('The shop has no settings');
  return { ...rows[0], reference };
}
