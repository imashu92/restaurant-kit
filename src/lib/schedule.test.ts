import { describe, expect, it } from "vitest";
import { USA } from "./region";
import {
  countPacks,
  formatWhen,
  isBulk,
  parseLocalTime,
  scheduleProblem,
  toLocalInput,
} from "./schedule";

const bulk = {
  minPacks: 10,
  leadHours: 24,
  maxDaysAhead: 60,
  unit: { one: "bucket", many: "buckets" },
};
const hours = { opens: "11:00", closes: "23:00" };
const now = new Date("2027-01-01T12:00:00+05:30");
const problem = (when: string | null, packs: number) =>
  scheduleProblem(when ? parseLocalTime(when) : null, packs, bulk, hours, now);

describe("bulk rule", () => {
  it("counts packs only, not sides", () => {
    const pack = { dish: "chicken", size: "Mini", feeds: 2 };
    expect(
      countPacks([
        { item: { pack }, qty: 6 },
        { item: { pack: { ...pack, size: "Family" } }, qty: 4 },
        { item: {}, qty: 30 },
      ]),
    ).toBe(10);
  });
  it("starts at the minimum and is off without settings", () => {
    expect(isBulk(9, bulk)).toBe(false);
    expect(isBulk(10, bulk)).toBe(true);
    expect(isBulk(500, null)).toBe(false);
  });
});

describe("other places", () => {
  it("follows the restaurant's clock through daylight saving", () => {
    const at = (v: string) => parseLocalTime(v, USA)?.toISOString();
    expect(at("2027-01-02T19:30")).toBe("2027-01-03T00:30:00.000Z");
    expect(at("2027-07-02T19:30")).toBe("2027-07-02T23:30:00.000Z");
    // Clocks go forward at 2:00 on 14 March 2027, so 2:30 doesn't exist, and back on 7 November.
    expect(at("2027-03-14T02:30")).toBeUndefined();
    expect(at("2027-03-14T03:30")).toBe("2027-03-14T07:30:00.000Z");
    expect(at("2027-11-07T12:00")).toBe("2027-11-07T17:00:00.000Z");
    expect(formatWhen("2027-01-03T00:30:00.000Z", USA)).toMatch(/Sat, Jan 2/);
  });
  it("accepts times after midnight when the kitchen closes late", () => {
    const late = { opens: "18:00", closes: "01:00" };
    const at = (v: string) =>
      scheduleProblem(parseLocalTime(v), 1, bulk, late, now);
    expect(at("2027-01-02T23:30")).toBeNull();
    expect(at("2027-01-03T00:30")).toBeNull();
    expect(at("2027-01-03T03:00")).toMatch(/between 18:00 and 01:00/);
  });
});

describe("choosing a time", () => {
  it("reads the field as Indian time", () => {
    expect(parseLocalTime("2027-01-02T19:30")?.toISOString()).toBe(
      "2027-01-02T14:00:00.000Z",
    );
    expect(toLocalInput(new Date("2027-01-02T14:00:00Z"))).toBe(
      "2027-01-02T19:30",
    );
  });
  it.each(["", "tomorrow", "2027-02-31T12:00", "2027-01-02T25:00"])(
    "rejects %j",
    (v) => expect(parseLocalTime(v)).toBeNull(),
  );
  it("needs a time for bulk orders only", () => {
    expect(problem(null, 9)).toBeNull();
    expect(problem(null, 10)).toMatch(
      /10 or more buckets need a date and time/,
    );
  });
  it("enforces notice for bulk orders", () => {
    expect(problem("2027-01-01T20:00", 10)).toMatch(/24 hours/);
    expect(problem("2027-01-02T12:00", 10)).toBeNull();
    expect(problem("2027-01-01T20:00", 2)).toBeNull();
  });
  it("rejects the past, too far ahead and closed hours", () => {
    expect(problem("2026-12-31T20:00", 1)).toMatch(/hour from now/);
    expect(problem("2027-06-01T12:00", 1)).toMatch(/60 days/);
    expect(problem("2027-01-03T03:00", 10)).toMatch(/between 11:00 and 23:00/);
  });
});
