import { describe, expect, it } from "vitest";
import { waNumber, whatsappLink, whatsappOrderText } from "./whatsapp";

describe("whatsapp", () => {
  it("normalises the phone number for wa.me", () => {
    expect(waNumber("+91 90000-00000")).toBe("919000000000");
    expect(whatsappLink("+919000000000")).toBe("https://wa.me/919000000000");
  });

  it("encodes the message text", () => {
    const url = whatsappLink("+919000000000", "2 × Biryani & raita\nTable 4");
    expect(url).toBe(
      "https://wa.me/919000000000?text=2%20%C3%97%20Biryani%20%26%20raita%0ATable%204",
    );
    expect(decodeURIComponent(new URL(url).searchParams.get("text")!)).toBe(
      "2 × Biryani & raita\nTable 4",
    );
  });

  it("builds an order message with lines, totals and details", () => {
    const text = whatsappOrderText("Sample Kitchen", {
      lines: [
        { name: "Mutton Biryani", qty: 2, unitPrice: 320 },
        {
          name: "Paneer Roll",
          details: "Large · Hot",
          qty: 1,
          unitPrice: 60,
        },
      ],
      subtotal: 700,
      tax: 35,
      total: 735,
      type: "dine_in",
      table: "4",
      name: " Asha ",
      notes: "Less spicy",
    });
    expect(text).toContain("Hi Sample Kitchen");
    expect(text).toContain("2 × Mutton Biryani — ₹640");
    expect(text).toContain("1 × Paneer Roll — ₹60\n   Large · Hot\n");
    expect(text).toContain("*Total: ₹735*");
    expect(text).toContain("Dine in · Table 4");
    expect(text).toContain("Name: Asha");
    expect(text).toContain("Notes: Less spicy");
  });

  it("leaves out empty details", () => {
    const text = whatsappOrderText("Sample Kitchen", {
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
