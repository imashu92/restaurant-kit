import { describe, expect, it } from "vitest";
import { orderingStatus, overrideFor } from "./opening";
import { USA } from "./region";

const hours = { opens: "11:00", closes: "23:00", lastOrder: "22:30" };
const at = (time: string) => new Date(`2027-01-04T${time}:00+05:30`);
const status = (time: string, override = null as never) =>
  orderingStatus(hours, override, at(time));

describe("opening hours", () => {
  it("takes orders from opening until the last order", () => {
    expect(status("10:59").open).toBe(false);
    expect(status("11:00")).toMatchObject({ open: true, extended: false });
    expect(status("22:29")).toMatchObject({
      open: true,
      until: at("22:30").toISOString(),
      changesInMs: 60_000,
    });
    expect(status("22:30").open).toBe(false);
    expect(status("03:00").open).toBe(false);
  });
  it("says why, and when to come back", () => {
    expect(status("03:00")).toMatchObject({
      reason: "closed",
      title: "We're closed right now",
      detail: "Orders open at 11:00 am.",
      resumesAt: at("11:00").toISOString(),
    });
    expect(status("22:45")).toMatchObject({
      title: "We've taken our last order for today",
      detail: "Orders open tomorrow at 11:00 am.",
    });
    expect(status("23:00")).toMatchObject({ title: "We're closed right now" });
  });
  it("works past midnight, without a last-order time, and around the clock", () => {
    const late = { opens: "18:00", closes: "01:00" };
    const open = (h: typeof late, t: string) =>
      orderingStatus(h, null, at(t)).open;
    expect(open(late, "23:59")).toBe(true);
    expect(open(late, "00:59")).toBe(true);
    expect(open(late, "01:00")).toBe(false);
    expect(open({ opens: "00:00", closes: "00:00" }, "04:00")).toBe(true);
    const lastAfterMidnight = { ...late, lastOrder: "00:30" };
    expect(orderingStatus(lastAfterMidnight, null, at("00:45"))).toMatchObject({
      title: "We've taken our last order for today",
      detail: "Orders open at 6:00 pm.",
    });
  });
  it("uses the restaurant's clock, also on the day clocks change", () => {
    const ny = { opens: "11:00", closes: "22:00" };
    const beforeOpening = new Date("2027-03-14T14:30:00Z"); // 10:30 in New York, after the change
    expect(orderingStatus(ny, null, beforeOpening, USA)).toMatchObject({
      open: false,
      changesInMs: 30 * 60_000,
    });
  });
});

describe("staff overrides", () => {
  const after = (time: string, change: Parameters<typeof overrideFor>[0]) =>
    overrideFor(change, hours, at(time))!;

  it("pauses for a while, then starts again by itself", () => {
    const pause = after("20:00", { action: "pause", minutes: 30 });
    expect(orderingStatus(hours, pause, at("20:29"))).toMatchObject({
      open: false,
      reason: "paused",
      detail: "Please try again at 8:30 pm.",
    });
    expect(orderingStatus(hours, pause, at("20:30")).open).toBe(true);
  });
  it("a pause that ends after the last order points to the next day", () => {
    const pause = after("22:00", { action: "pause", minutes: 60 });
    expect(orderingStatus(hours, pause, at("22:01"))).toMatchObject({
      reason: "paused",
      detail: "Please try again tomorrow at 11:00 am.",
    });
  });
  it("pauses for the rest of today, also after midnight", () => {
    const rest = after("20:00", { action: "pause", minutes: null });
    expect(new Date(rest.until).getTime()).toBe(
      at("11:00").getTime() + 24 * 3_600_000,
    );
    expect(after("00:30", { action: "pause", minutes: null }).until).toBe(
      at("11:00").toISOString(),
    );
  });
  it("keeps taking orders after the last one, for the time chosen", () => {
    const extend = after("22:40", { action: "extend", minutes: 60 });
    expect(orderingStatus(hours, extend, at("23:39"))).toMatchObject({
      open: true,
      extended: true,
      until: at("23:40").toISOString(),
    });
    expect(orderingStatus(hours, extend, at("23:40")).open).toBe(false);
  });
  it("kept open into opening time, it carries on as a normal day", () => {
    const early = after("10:30", { action: "extend", minutes: 60 });
    expect(orderingStatus(hours, early, at("10:45"))).toMatchObject({
      open: true,
      until: at("22:30").toISOString(),
    });
  });
  it("can be taken back", () => {
    expect(overrideFor({ action: "reset" }, hours)).toBeNull();
  });
});
