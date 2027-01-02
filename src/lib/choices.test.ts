import { describe, expect, it } from "vitest";
import {
  choiceRule,
  choicesText,
  isSoldOut,
  lineKey,
  priceLine,
  startingPrice,
} from "./choices";
import type { ChoiceList, MenuItem } from "./menu-types";

const HEAT: ChoiceList = {
  id: "heat",
  name: "Spice level",
  min: 1,
  max: 1,
  options: [
    { id: "mild", name: "Mild", price: 0, veg: true },
    { id: "hot", name: "Hot", price: 0, veg: true },
  ],
};
const EXTRAS: ChoiceList = {
  id: "extras",
  name: "Extras",
  min: 0,
  max: 2,
  options: [
    { id: "cheese", name: "Cheese", price: 40, veg: true },
    { id: "chicken", name: "Chicken", price: 90, veg: false },
    { id: "corn", name: "Corn", price: 20, veg: true },
  ],
};
const PIZZA: MenuItem = {
  id: "pizza",
  name: "Garden Pizza",
  category: "pizza",
  description: "",
  price: 200,
  veg: true,
  spice: 0,
  serves: "",
  art: "pizza",
  sizes: [
    { id: "small", name: "Small", price: 200 },
    { id: "large", name: "Large", price: 350 },
  ],
  choices: [HEAT, EXTRAS],
};
const PLAIN: MenuItem = { ...PIZZA, sizes: undefined, choices: undefined };
const pick = (size: string | undefined, ...options: string[]) => ({
  size,
  options,
});
/** The dish with one size or option changed. */
const withList = (change: Partial<ChoiceList>, base = EXTRAS): MenuItem => ({
  ...PIZZA,
  choices: [HEAT, { ...base, ...change }],
});

describe("priceLine", () => {
  it("adds extras to the price of the size, and copies the names", () => {
    expect(
      priceLine(PIZZA, pick("large", "heat/hot", "extras/cheese")),
    ).toEqual({
      unitPrice: 390,
      veg: true,
      size: { id: "large", name: "Large" },
      choices: [
        { id: "heat/hot", list: "Spice level", name: "Hot", price: 0 },
        { id: "extras/cheese", list: "Extras", name: "Cheese", price: 40 },
      ],
      problem: undefined,
    });
  });
  it("charges the dish price when there are no sizes", () => {
    expect(priceLine(PLAIN)).toEqual({
      unitPrice: 200,
      veg: true,
      problem: undefined,
    });
  });
  it("marks a veg dish with a non-veg extra as non-veg", () => {
    expect(
      priceLine(PIZZA, pick("small", "heat/mild", "extras/chicken")).veg,
    ).toBe(false);
  });
  it("says what is missing, size first", () => {
    expect(priceLine(PIZZA).problem).toEqual({
      message: "Choose a size",
      missing: "size",
    });
    expect(priceLine(PIZZA, pick("small")).problem).toEqual({
      message: "Spice level: choose one",
      missing: "heat",
    });
    expect(
      priceLine(withList({ min: 2 }), pick("small", "heat/hot", "extras/corn"))
        .problem?.message,
    ).toBe("Extras: choose one more");
  });
  it.each([
    ["an unknown size", pick("huge", "heat/hot"), /size .* no longer/],
    [
      "an unknown option",
      pick("small", "heat/hot", "extras/gold"),
      /no longer available/,
    ],
    [
      "an option from a list the dish doesn't use",
      pick("small", "heat/hot", "drinks/cola"),
      /no longer available/,
    ],
    [
      "too many picks",
      pick(
        "small",
        "heat/hot",
        "extras/cheese",
        "extras/corn",
        "extras/chicken",
      ),
      /at most 2/,
    ],
    [
      "two from a list of one",
      pick("small", "heat/hot", "heat/mild"),
      /at most 1/,
    ],
  ])("refuses %s", (_, sel, message) => {
    const { problem } = priceLine(PIZZA, sel);
    expect(problem?.message).toMatch(message);
    expect(problem?.missing).toBeUndefined();
  });
  it("refuses choices on a dish that has none", () => {
    expect(priceLine(PLAIN, pick("small")).problem).toBeTruthy();
    expect(priceLine(PLAIN, pick(undefined, "heat/hot")).problem).toBeTruthy();
  });
  it("refuses sold-out sizes and options", () => {
    const sizes = PIZZA.sizes!.map((s) => ({
      ...s,
      soldOut: s.id === "large",
    }));
    expect(
      priceLine({ ...PIZZA, sizes }, pick("large", "heat/hot")).problem
        ?.message,
    ).toMatch(/Large, is sold out/);
    const options = EXTRAS.options.map((o) => ({
      ...o,
      soldOut: o.id === "corn",
    }));
    expect(
      priceLine(withList({ options }), pick("small", "heat/hot", "extras/corn"))
        .problem?.message,
    ).toMatch(/Corn is sold out/);
  });
  it("counts an option once even if it is sent twice", () => {
    expect(
      priceLine(PIZZA, pick("small", "heat/hot", "extras/corn", "extras/corn"))
        .unitPrice,
    ).toBe(220);
  });
});

describe("lineKey", () => {
  it("ignores the order of picks, and is the dish id without choices", () => {
    expect(lineKey("pizza", pick("small", "a/1", "b/2"))).toBe(
      lineKey("pizza", pick("small", "b/2", "a/1")),
    );
    expect(lineKey("pizza", pick("small"))).not.toBe(
      lineKey("pizza", pick("large")),
    );
    expect(lineKey("naan", { options: [] })).toBe("naan");
    expect(lineKey("pizza", pick("small", "a/1", "a/1"))).toBe(
      lineKey("pizza", pick("small", "a/1")),
    );
  });
});

describe("startingPrice", () => {
  it("is the cheapest size that can be ordered", () => {
    expect(startingPrice(PIZZA)).toEqual({ price: 200, from: true });
    const sizes = PIZZA.sizes!.map((s) => ({
      ...s,
      soldOut: s.id === "small",
    }));
    expect(startingPrice({ ...PIZZA, sizes })).toEqual({
      price: 350,
      from: false,
    });
  });
  it("has no 'from' when optional extras are the only thing that costs more", () => {
    expect(startingPrice({ ...PLAIN, choices: [HEAT, EXTRAS] })).toEqual({
      price: 200,
      from: false,
    });
  });
  it("includes what a required list costs at least", () => {
    expect(
      startingPrice({ ...PLAIN, choices: [{ ...EXTRAS, min: 1 }] }),
    ).toEqual({ price: 220, from: true });
  });
  it("counts what is already picked, and agrees with the price once everything is", () => {
    const extra = pick(undefined, "extras/cheese");
    expect(startingPrice(PIZZA, extra)).toEqual({ price: 240, from: true });
    const one = { ...PIZZA, sizes: [PIZZA.sizes![0]] };
    expect(startingPrice(one, extra)).toEqual({ price: 240, from: false });
    const done = pick("large", "heat/hot", "extras/corn", "extras/cheese");
    expect(startingPrice(PIZZA, done)).toEqual({
      price: priceLine(PIZZA, done).unitPrice,
      from: false,
    });
    // One of two is picked: the cheapest of the others comes on top.
    const two = { ...PLAIN, choices: [{ ...EXTRAS, min: 2 }] };
    expect(startingPrice(two, extra)).toEqual({ price: 260, from: true });
  });
});

describe("isSoldOut", () => {
  it("is true when nothing the dish needs is left", () => {
    expect(isSoldOut(PIZZA)).toBe(false);
    expect(isSoldOut({ ...PIZZA, soldOut: true })).toBe(true);
    const all = <T extends object>(list: T[]) =>
      list.map((x) => ({ ...x, soldOut: true }));
    expect(isSoldOut({ ...PIZZA, sizes: all(PIZZA.sizes!) })).toBe(true);
    // Optional extras running out doesn't stop the dish; a required list does.
    expect(isSoldOut(withList({ options: all(EXTRAS.options) }))).toBe(false);
    expect(isSoldOut(withList({ min: 1, options: all(EXTRAS.options) }))).toBe(
      true,
    );
  });
});

it("describes the rule of a list", () => {
  expect(choiceRule(HEAT)).toBe("Choose one");
  expect(choiceRule(EXTRAS)).toBe("Optional, up to 2");
  expect(choiceRule({ ...EXTRAS, max: 3 })).toBe("Optional");
  expect(choiceRule({ ...EXTRAS, min: 1 })).toBe("Choose 1 to 2");
  expect(choiceRule({ ...EXTRAS, min: 2 })).toBe("Choose 2");
});

it("writes choices out for people", () => {
  expect(choicesText(priceLine(PIZZA, pick("large", "heat/hot")))).toBe(
    "Large · Hot",
  );
  expect(choicesText({})).toBe("");
});
