import { describe, expect, it } from "vitest";
import {
  computeTotals,
  moneyFormatter,
  priceFromInput,
  priceToInput,
} from "./money";
import { INDIA, parsePhone, phoneHref, UK, USA } from "./region";

describe("money by region", () => {
  it("writes amounts the local way", () => {
    expect(moneyFormatter(INDIA)(145000)).toBe("₹1,45,000");
    expect(moneyFormatter(USA)(1250)).toBe("$12.50");
    expect(moneyFormatter(UK)(900)).toBe("£9.00");
  });
  it("reads the price staff type without losing a cent", () => {
    expect(priceFromInput("12.5", USA)).toBe(1250);
    expect(priceFromInput("19.99", USA)).toBe(1999);
    expect(priceFromInput("320", INDIA)).toBe(320);
    for (const bad of ["", "abc", "1.2.3", "12.345", "-5"])
      expect(priceFromInput(bad, USA)).toBeNull();
    expect(priceFromInput("320.50", INDIA)).toBeNull();
    expect(priceFromInput(priceToInput(1999, USA), USA)).toBe(1999);
  });
  it("adds tax, or finds it inside the price", () => {
    const lines = [{ unitPrice: 1200, qty: 1 }];
    expect(computeTotals(lines, 0.2, false)).toEqual({
      subtotal: 1200,
      tax: 240,
      total: 1440,
    });
    expect(computeTotals(lines, 0.2, true)).toEqual({
      subtotal: 1000,
      tax: 200,
      total: 1200,
    });
  });
});

describe("phone numbers", () => {
  it.each([
    [INDIA, "+91 98765 43210", "9876543210"],
    [INDIA, "09876543210", "9876543210"],
    [INDIA, "9198765432", "9198765432"],
    [USA, "(212) 555-0142", "2125550142"],
    [USA, "+1 212.555.0142", "2125550142"],
    [UK, "07700 900123", "7700900123"],
    [UK, "+44 (0)7700 900123", "7700900123"],
  ])("%#: understands %s", (region, input, stored) =>
    expect(parsePhone(input, region.phone)).toBe(stored),
  );
  it("rejects numbers from elsewhere", () => {
    expect(parsePhone("12345", INDIA.phone)).toBeNull();
    expect(parsePhone("+44 7700 900123", INDIA.phone)).toBeNull();
  });
  it("dials from any phone", () =>
    expect(phoneHref("7700900123", UK)).toBe("tel:+447700900123"));
});
