import { describe, expect, it } from "vitest";
import { waNumber, whatsappLink, whatsappOrderText } from "./whatsapp";

describe("whatsapp", () => {
  it("normalises the phone number for wa.me", () => {
    expect(waNumber("+91 99182-46005")).toBe("919918246005");
    expect(whatsappLink("+919918246005")).toBe("https://wa.me/919918246005");
  });

  it("encodes the message text", () => {
    const url = whatsappLink("+919918246005", "2 × Biryani & raita\nTable 4");
    expect(url).toBe(
      "https://wa.me/919918246005?text=2%20%C3%97%20Biryani%20%26%20raita%0ATable%204",
    );
    expect(decodeURIComponent(new URL(url).searchParams.get("text")!)).toBe(
      "2 × Biryani & raita\nTable 4",
    );
  });

  it("builds an order message with lines, totals and details", () => {
    const text = whatsappOrderText("Handi House", {
      lines: [
        { name: "Mutton Biryani", qty: 2, unitPrice: 320 },
        { name: "Butter Naan", qty: 1, unitPrice: 60 },
      ],
      subtotal: 700,
      tax: 35,
      total: 735,
      type: "dine_in",
      table: "4",
      name: " Asha ",
      notes: "Less spicy",
    });
    expect(text).toContain("Hi Handi House");
    expect(text).toContain("2 × Mutton Biryani — ₹640");
    expect(text).toContain("*Total: ₹735*");
    expect(text).toContain("Dine in · Table 4");
    expect(text).toContain("Name: Asha");
    expect(text).toContain("Notes: Less spicy");
  });

  it("leaves out empty details", () => {
    const text = whatsappOrderText("Handi House", {
      lines: [{ name: "Tea", qty: 1, unitPrice: 20 }],
      subtotal: 20,
      tax: 1,
      total: 21,
    });
    expect(text).not.toContain("Name:");
    expect(text).not.toContain("Notes:");
    expect(text.trim().endsWith("*Total: ₹21*")).toBe(true);
  });
});
