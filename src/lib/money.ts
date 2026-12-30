const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatINR = (rupees: number) => inr.format(rupees);

export interface Totals {
  subtotal: number;
  tax: number;
  total: number;
}

/** Prices are whole rupees; tax is rounded to the nearest rupee. */
export function computeTotals(
  lines: { unitPrice: number; qty: number }[],
  taxRate: number,
): Totals {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const tax = Math.round(subtotal * taxRate);
  return { subtotal, tax, total: subtotal + tax };
}
