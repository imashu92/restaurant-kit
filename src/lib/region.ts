/**
 * Everything that depends on the country: money, tax, clock and phone numbers. Use a preset, or copy one and change it:
 * `region: { ...USA, timeZone: "America/Chicago" }`.
 */
export interface Region {
  /** How numbers and dates are written, e.g. "en-IN". The kit's own wording is English. */
  locale: string;
  /** ISO 4217 code, e.g. "INR". */
  currency: string;
  /**
   * Prices are stored as whole numbers. 0: price 320 means ₹320. 2: price 1250 means $12.50 (cents).
   * Don't change it once there are orders: saved amounts would be read differently.
   */
  priceDecimals: 0 | 2 | 3;
  /** The restaurant's time zone (IANA name). Opening hours and booked times use it, wherever the customer is. */
  timeZone: string;
  tax: {
    /** Shown on bills: "GST", "VAT", "Sales tax". The rate is TAX_RATE in the app's config. */
    name: string;
    /** true when menu prices already contain the tax, as in the UK and EU. */
    included: boolean;
  };
  phone: {
    /** Digits only, without "+". */
    countryCode: string;
    /** What people dial before a number inside the country, if anything. */
    trunkPrefix?: string;
    /** A valid mobile number without country code or trunk prefix. */
    pattern: RegExp;
    /** Example or hint inside the empty field. */
    hint: string;
    /** Shown when the number isn't valid. */
    error: string;
  };
  /** How people pay in person, e.g. "Cash or card". */
  payInPerson: string;
}

export const INDIA: Region = {
  locale: "en-IN",
  currency: "INR",
  priceDecimals: 0,
  timeZone: "Asia/Kolkata",
  tax: { name: "GST", included: false },
  phone: {
    countryCode: "91",
    trunkPrefix: "0",
    pattern: /^[6-9]\d{9}$/,
    hint: "10-digit number",
    error: "Enter a valid 10-digit mobile number",
  },
  payInPerson: "Cash or UPI",
};

export const USA: Region = {
  locale: "en-US",
  currency: "USD",
  priceDecimals: 2,
  timeZone: "America/New_York",
  tax: { name: "Sales tax", included: false },
  phone: {
    countryCode: "1",
    pattern: /^[2-9]\d{2}[2-9]\d{6}$/,
    hint: "10-digit number",
    error: "Enter a valid 10-digit phone number",
  },
  payInPerson: "Cash or card",
};

export const UK: Region = {
  locale: "en-GB",
  currency: "GBP",
  priceDecimals: 2,
  timeZone: "Europe/London",
  tax: { name: "VAT", included: true },
  phone: {
    countryCode: "44",
    trunkPrefix: "0",
    pattern: /^7\d{9}$/,
    hint: "07…",
    error: "Enter a valid UK mobile number",
  },
  payInPerson: "Cash or card",
};

/** The number as stored: no spaces, country code or trunk prefix. Null if it isn't valid in this region. */
export function parsePhone(
  input: string,
  { countryCode, trunkPrefix, pattern }: Region["phone"],
): string | null {
  const digits = input.replace(/[\s().-]/g, "").replace(/^\+/, "");
  const international = digits.startsWith(countryCode)
    ? digits.slice(countryCode.length)
    : null;
  // "+44 (0)7…" is a common way to write a number: both prefixes at once.
  const candidates = [digits, international].flatMap((d) =>
    d === null
      ? []
      : trunkPrefix && d.startsWith(trunkPrefix)
        ? [d, d.slice(trunkPrefix.length)]
        : [d],
  );
  return candidates.find((d) => pattern.test(d)) ?? null;
}

/** A tel: link that works from any phone. */
export const phoneHref = (stored: string, { phone }: Region) =>
  `tel:+${phone.countryCode}${stored}`;
