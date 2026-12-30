import { INDIA } from "./region";
import { describe, expect, it } from "vitest";
import { MENU, MENU_BY_ID } from "@brand/menu";
import { applyOverrides, MenuOverrideSchema } from "./menu";
import { computeTotals } from "./money";
import {
  buildOrderLines,
  byDue,
  canTransition,
  createOrderSchema,
  CreateOrderSchema,
  OrderError,
  type Order,
} from "./orders";

describe("computeTotals", () => {
  it("adds rounded GST", () => {
    expect(
      computeTotals(
        [
          { unitPrice: 220, qty: 2 },
          { unitPrice: 45, qty: 1 },
        ],
        0.05,
      ),
    ).toEqual({
      subtotal: 485,
      tax: 24, // 24.25 -> 24
      total: 509,
    });
  });
});

describe("buildOrderLines", () => {
  it("prices from the server menu and merges duplicate lines", () => {
    const r = buildOrderLines(
      [
        { itemId: "butter-naan", qty: 2 },
        { itemId: "butter-naan", qty: 1 },
      ],
      MENU_BY_ID,
      new Set(),
    );
    expect(r.lines).toEqual([
      {
        itemId: "butter-naan",
        name: "Butter Naan",
        veg: true,
        unitPrice: 45,
        qty: 3,
      },
    ]);
    expect(r.subtotal).toBe(135);
  });
  it("rejects unknown and sold-out items", () => {
    expect(() =>
      buildOrderLines([{ itemId: "nope", qty: 1 }], MENU_BY_ID, new Set()),
    ).toThrow(OrderError);
    expect(() =>
      buildOrderLines(
        [{ itemId: "butter-naan", qty: 1 }],
        MENU_BY_ID,
        new Set(["butter-naan"]),
      ),
    ).toThrow(/sold out/);
  });
  it("caps merged quantity at 20", () => {
    const r = buildOrderLines(
      [
        { itemId: "butter-naan", qty: 20 },
        { itemId: "butter-naan", qty: 20 },
      ],
      MENU_BY_ID,
      new Set(),
    );
    expect(r.lines[0].qty).toBe(20);
  });
});

describe("CreateOrderSchema", () => {
  const base = {
    type: "takeaway",
    name: "Asha",
    phone: "98765 43210",
    items: [{ itemId: "butter-naan", qty: 1 }],
  };
  it("normalises Indian phone numbers", () => {
    for (const p of ["+91 98765 43210", "09876543210", "98765-43210"]) {
      const r = CreateOrderSchema.safeParse({ ...base, phone: p });
      expect(r.success && r.data.phone).toBe("9876543210");
    }
  });
  it("rejects bad phones, empty carts and dine-in without a table", () => {
    expect(
      CreateOrderSchema.safeParse({ ...base, phone: "12345" }).success,
    ).toBe(false);
    expect(CreateOrderSchema.safeParse({ ...base, items: [] }).success).toBe(
      false,
    );
    expect(
      CreateOrderSchema.safeParse({ ...base, type: "dine_in" }).success,
    ).toBe(false);
    expect(
      CreateOrderSchema.safeParse({ ...base, type: "dine_in", table: "5" })
        .success,
    ).toBe(true);
  });
  it("lets guests at a table leave out name and phone, but nobody else", () => {
    const items = base.items;
    const table = CreateOrderSchema.safeParse({
      type: "dine_in",
      table: "5",
      items,
    });
    expect(table.success && [table.data.name, table.data.phone]).toEqual([
      "",
      "",
    ]);
    // A number that is given must still work, or staff would ring a stranger.
    expect(
      CreateOrderSchema.safeParse({
        type: "dine_in",
        table: "5",
        phone: "123",
        items,
      }).success,
    ).toBe(false);
    for (const type of ["takeaway", "delivery"])
      for (const missing of ["name", "phone"]) {
        const r = CreateOrderSchema.safeParse({
          ...base,
          type,
          address: "12 Lanka Road, Varanasi",
          [missing]: "",
        });
        expect(r.error?.issues[0].path, `${type} ${missing}`).toEqual([
          missing,
        ]);
      }
  });
  it("rejects absurd quantities", () => {
    expect(
      CreateOrderSchema.safeParse({
        ...base,
        items: [{ itemId: "x", qty: 999 }],
      }).success,
    ).toBe(false);
  });
});

describe("byDue", () => {
  it("puts the longest wait first and later bookings last", () => {
    const o = (id: string, createdAt: string, scheduledFor?: string) =>
      ({ id, createdAt, scheduledFor }) as Order;
    const list = [
      o("new", "2027-01-01T10:20:00.000Z"),
      o("booked", "2026-12-30T10:00:00.000Z", "2027-01-03T10:00:00.000Z"),
      o("old", "2027-01-01T10:00:00.000Z"),
    ];
    expect(list.toSorted(byDue).map((x) => x.id)).toEqual([
      "old",
      "new",
      "booked",
    ]);
  });
});

describe("order status machine", () => {
  it("only moves forward, with cancel allowed before completion", () => {
    expect(canTransition("placed", "accepted")).toBe(true);
    expect(canTransition("placed", "ready")).toBe(false);
    expect(canTransition("ready", "cancelled")).toBe(true);
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(canTransition("cancelled", "placed")).toBe(false);
  });
});

describe("menu overrides (owner price edits)", () => {
  it("applies only the edited fields and leaves other dishes alone", () => {
    const out = applyOverrides(MENU, { "butter-naan": { price: 60 } });
    const naan = out.find((i) => i.id === "butter-naan")!;
    expect(naan.price).toBe(60);
    expect(naan.name).toBe("Butter Naan");
    expect(out.find((i) => i.id === "chicken-mini")!.price).toBe(400);
  });
  it("charges the edited price on new orders", () => {
    const menu = new Map(
      applyOverrides(MENU, { "butter-naan": { price: 60 } }).map((i) => [
        i.id,
        i,
      ]),
    );
    const r = buildOrderLines(
      [{ itemId: "butter-naan", qty: 2 }],
      menu,
      new Set(),
    );
    expect(r.lines[0].unitPrice).toBe(60);
    expect(r.subtotal).toBe(120);
  });
  it("validates owner edits", () => {
    expect(MenuOverrideSchema.safeParse({ price: 250 }).success).toBe(true);
    expect(MenuOverrideSchema.safeParse({ price: 0 }).success).toBe(false);
    expect(MenuOverrideSchema.safeParse({ price: 12.5 }).success).toBe(false);
    expect(MenuOverrideSchema.safeParse({ price: 1e9 }).success).toBe(false);
    expect(MenuOverrideSchema.safeParse({ name: "x" }).success).toBe(false);
  });
});

describe("ways to order", () => {
  const order = {
    name: "Asha",
    phone: "9876543210",
    items: [{ itemId: "chicken-mini", qty: 1 }],
  };
  const dineInOnly = createOrderSchema({
    region: INDIA,
    orderTypes: ["dine_in"],
    maxQty: 20,
  });

  it("needs an address for delivery", () => {
    const bad = CreateOrderSchema.safeParse({ ...order, type: "delivery" });
    expect(bad.error?.issues[0].path).toEqual(["address"]);
    expect(
      CreateOrderSchema.safeParse({
        ...order,
        type: "delivery",
        address: "12 Lanka Road, Sampletown",
      }).success,
    ).toBe(true);
  });
  it("refuses a way of ordering the brand doesn't offer", () => {
    expect(
      dineInOnly.safeParse({
        ...order,
        type: "delivery",
        address: "12 Lanka Road, Sampletown",
      }).success,
    ).toBe(false);
  });
  it("uses the brand's quantity limit", () => {
    const items = [{ itemId: "chicken-mini", qty: 50 }];
    const big = createOrderSchema({
      region: INDIA,
      orderTypes: ["takeaway"],
      maxQty: 100,
    });
    expect(big.safeParse({ ...order, type: "takeaway", items }).success).toBe(
      true,
    );
    expect(
      CreateOrderSchema.safeParse({ ...order, type: "takeaway", items })
        .success,
    ).toBe(false);
  });
});
