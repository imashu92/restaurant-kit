import { describe, expect, it } from "vitest";
import {
  countBuckets,
  isBulk,
  parseLocalTime,
  scheduleProblem,
  toLocalInput,
} from "./schedule";

const bulk = { minBuckets: 10, leadHours: 24, maxDaysAhead: 60 };
const hours = { opens: "11:00", closes: "23:00" };
const now = new Date("2027-01-01T12:00:00+05:30");
const problem = (when: string | null, buckets: number) =>
  scheduleProblem(
    when ? parseLocalTime(when) : null,
    buckets,
    bulk,
    hours,
    now,
  );

describe("bulk rule", () => {
  it("counts buckets only, not sides", () => {
    const bucket = { dish: "chicken", size: "Mini", feeds: 2 };
    expect(
      countBuckets([
        { item: { bucket }, qty: 6 },
        { item: { bucket: { ...bucket, size: "Family" } }, qty: 4 },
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
    expect(problem(null, 10)).toMatch(/need a date and time/);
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
