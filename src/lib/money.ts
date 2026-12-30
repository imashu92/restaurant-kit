import { BRAND } from "@brand/config";
import type { Region } from "./region";

/**
 * Amounts are whole numbers in the region's price unit (rupees in India, cents in the US), so sums are always exact.
 */
export function moneyFormatter({ locale, currency, priceDecimals }: Region) {
  const format = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: priceDecimals,
    maximumFractionDigits: priceDecimals,
  });
  return (amount: number) => format.format(amount / 10 ** priceDecimals);
}

export const formatMoney = moneyFormatter(BRAND.region);

/** "₹", "$", "£": for labels next to a price field. */
export const CURRENCY_SYMBOL =
  new Intl.NumberFormat(BRAND.region.locale, {
    style: "currency",
    currency: BRAND.region.currency,
  })
    .formatToParts(0)
    .find((p) => p.type === "currency")?.value ?? BRAND.region.currency;

/** A stored price as staff type it: 1250 becomes "12.50" in the US, 320 stays "320" in India. */
export const priceToInput = (amount: number, { priceDecimals }: Region) =>
  (amount / 10 ** priceDecimals).toFixed(priceDecimals);

/** What staff typed, as a stored price. Null if it isn't a price this region can hold. */
export function priceFromInput(
  text: string,
  { priceDecimals }: Region,
): number | null {
  const m = /^(\d{1,7})(?:\.(\d*))?$/.exec(text.trim());
  const fraction = m?.[2] ?? "";
  if (!m || fraction.length > priceDecimals) return null;
  return Number(m[1] + fraction.padEnd(priceDecimals, "0"));
}

export interface Totals {
  subtotal: number;
  tax: number;
  total: number;
}

/** Tax is rounded to the nearest price unit. When prices include it, the total is what the menu says. */
export function computeTotals(
  lines: { unitPrice: number; qty: number }[],
  taxRate: number,
  taxIncluded = BRAND.region.tax.included,
): Totals {
  const sum = lines.reduce((n, l) => n + l.unitPrice * l.qty, 0);
  if (taxIncluded) {
    const tax = Math.round((sum * taxRate) / (1 + taxRate));
    return { subtotal: sum - tax, tax, total: sum };
  }
  const tax = Math.round(sum * taxRate);
  return { subtotal: sum, tax, total: sum + tax };
}

/** The sum of the prices on the menu, for places that show one amount before checkout. */
export const menuTotal = (t: Totals) =>
  BRAND.region.tax.included ? t.total : t.subtotal;
