import { INDIA } from "./region";
import { describe, expect, it } from "vitest";
import { MENU_BY_ID } from "@brand/menu";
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
  it("adds up a dish that is sent twice, and refuses more than 20 instead of cutting", () => {
    const order = (qty: number) =>
      buildOrderLines(
        [
          { itemId: "butter-naan", qty },
          { itemId: "butter-naan", qty },
        ],
        MENU_BY_ID,
        new Set(),
      );
    expect(order(10).lines).toMatchObject([{ qty: 20 }]);
    expect(() => order(15)).toThrow("at most 20 of Butter Naan");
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
          address: "12 Station Road, Pune",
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

describe("choices in an order", () => {
  const build = (...items: Parameters<typeof buildOrderLines>[0]) =>
    buildOrderLines(items, MENU_BY_ID, new Set());
  const roll = (size: string, ...options: string[]) => ({
    itemId: "paneer-roll",
    qty: 1,
    size,
    options,
  });

  it("prices each way of having a dish on its own line", () => {
    const { lines, subtotal } = build(
      roll("regular", "heat/mild"),
      roll("large", "heat/hot", "extras/cheese"),
      roll("large", "extras/cheese", "heat/hot"),
    );
    expect(lines).toEqual([
      {
        itemId: "paneer-roll",
        name: "Paneer Roll",
        veg: true,
        unitPrice: 120,
        qty: 1,
        size: { id: "regular", name: "Regular" },
        choices: [
          { id: "heat/mild", list: "Spice level", name: "Mild", price: 0 },
        ],
      },
      {
        itemId: "paneer-roll",
        name: "Paneer Roll",
        veg: true,
        unitPrice: 200,
        qty: 2,
        size: { id: "large", name: "Large" },
        choices: [
          { id: "heat/hot", list: "Spice level", name: "Hot", price: 0 },
          { id: "extras/cheese", list: "Extras", name: "Cheese", price: 20 },
        ],
      },
    ]);
    expect(subtotal).toBe(520);
  });
  it("marks the line non-veg when an extra is", () => {
    expect(
      build(roll("regular", "heat/mild", "extras/chicken")).lines[0].veg,
    ).toBe(false);
  });
  it("names the dish when a choice is missing or wrong", () => {
    expect(() => build({ itemId: "paneer-roll", qty: 1 })).toThrow(
      "Paneer Roll: Choose a size.",
    );
    expect(() => build(roll("regular"))).toThrow(
      "Paneer Roll: Spice level: choose one.",
    );
    expect(() => build(roll("regular", "heat/mild", "sauces/mint"))).toThrow(
      /no longer available/,
    );
    expect(() => build({ itemId: "butter-naan", qty: 1, size: "big" })).toThrow(
      OrderError,
    );
  });
  it("counts every way of having a dish towards its limit", () => {
    const many = (qty: number, heat: string) => ({
      ...roll("regular", heat),
      qty,
    });
    expect(
      build(many(12, "heat/mild"), many(8, "heat/hot")).lines,
    ).toHaveLength(2);
    expect(() => build(many(12, "heat/mild"), many(9, "heat/hot"))).toThrow(
      "at most 20 of Paneer Roll",
    );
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
