import { describe, expect, it } from "vitest";
import { readCart, setLine, type SavedLine } from "./cart-storage";

describe("readCart", () => {
  it("brings a cart saved by an older version along", () => {
    expect(
      readCart('{"items":{"naan":2,"roll":1,"bad":0,"worse":"x"},"table":"5"}'),
    ).toEqual({
      lines: [
        { itemId: "naan", qty: 2 },
        { itemId: "roll", qty: 1 },
      ],
      table: "5",
    });
  });
  it("gives back what it saved", () => {
    const cart = {
      lines: [
        {
          itemId: "roll",
          size: "large",
          options: ["heat/hot"],
          qty: 2,
          name: "Roll",
        },
        { itemId: "roll", size: "regular", qty: 1, name: "Roll" },
      ],
      table: null,
    };
    expect(readCart(JSON.stringify(cart))).toEqual(cart);
  });
  it.each([null, "", "nonsense", "null", "[]", '{"lines":[null,3,{}]}'])(
    "starts empty from %j",
    (json) => expect(readCart(json)).toEqual({ lines: [], table: null }),
  );
});

describe("setLine", () => {
  const roll = (size: string) => ({ itemId: "roll", size });
  const lines: SavedLine[] = [
    { ...roll("large"), qty: 2 },
    { itemId: "naan", qty: 1 },
  ];
  it("adds, changes and removes one line and keeps the order", () => {
    expect(setLine(lines, roll("large"), 3, 20).map((l) => l.qty)).toEqual([
      3, 1,
    ]);
    expect(setLine(lines, roll("regular"), 1, 20)).toHaveLength(3);
    expect(setLine(lines, roll("large"), 0, 20)).toEqual([lines[1]]);
  });
  it("counts all lines of a dish towards its limit", () => {
    expect(setLine(lines, roll("regular"), 9, 5).at(-1)!.qty).toBe(3);
    expect(setLine(lines, roll("regular"), 1, 2)).toEqual(lines);
  });
});
