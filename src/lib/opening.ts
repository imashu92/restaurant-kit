import { BRAND } from "@brand/config";
import type { OpeningHours } from "./brand";
import { parseLocalTime, toLocalInput } from "./schedule";
import type { Store } from "./store/types";

/** Whether orders are taken right now. Decided on the server: a customer's phone may have the wrong time. */
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** What staff chose on the orders page, until it runs out: stop early, or keep going after the last order. */
export interface OrderingOverride {
  open: boolean;
  until: string;
}

export type OrderingStatus =
  | {
      open: true;
      /** When orders stop. */
      until: string;
      /** Staff kept orders open past the usual time. */
      extended: boolean;
      changesInMs: number;
    }
  | {
      open: false;
      reason: "closed" | "paused";
      /** For customers: why, and when to come back. */
      title: string;
      detail: string;
      resumesAt: string;
      changesInMs: number;
    };

const clockOf = (d: Date, region = BRAND.region) =>
  toLocalInput(d, region).slice(11);

/** From `start` up to, not including, `end`. Works past midnight; the same time twice means all day. */
const within = (clock: string, start: string, end: string) =>
  start < end ? clock >= start && clock < end : clock >= start || clock < end;

/** The next time the restaurant's clock shows `clock`. */
function nextAt(clock: string, after: Date, region = BRAND.region): Date {
  for (let day = 0; day < 4; day++) {
    const date = toLocalInput(new Date(after.getTime() + day * DAY), region);
    const at = parseLocalTime(`${date.slice(0, 10)}T${clock}`, region);
    if (at && at > after) return at;
  }
  throw new Error(`Not a time on a 24-hour clock: ${clock}`);
}

export const formatClock = (iso: string, region = BRAND.region) =>
  new Date(iso).toLocaleTimeString(region.locale, {
    timeZone: region.timeZone,
    hour: "numeric",
    minute: "2-digit",
  });

/** "at 11:00 am", "tomorrow at 11:00 am" or "on Friday at 11:00 am". */
export function formatResume(
  iso: string,
  now = new Date(),
  region = BRAND.region,
): string {
  const day = (d: Date) => toLocalInput(d, region).slice(0, 10);
  const at = new Date(iso);
  const time = `at ${formatClock(iso, region)}`;
  if (day(at) === day(now)) return time;
  if (day(at) === day(new Date(now.getTime() + DAY))) return `tomorrow ${time}`;
  const weekday = at.toLocaleDateString(region.locale, {
    timeZone: region.timeZone,
    weekday: "long",
  });
  return `on ${weekday} ${time}`;
}

export function orderingStatus(
  hours: OpeningHours,
  override: OrderingOverride | null,
  now = new Date(),
  region = BRAND.region,
): OrderingStatus {
  const last = hours.lastOrder ?? hours.closes;
  const takesOrders = (d: Date) =>
    within(clockOf(d, region), hours.opens, last);
  const until = override && new Date(override.until);
  const active = until && until > now ? { open: override.open, until } : null;
  const wait = (d: Date) => ({ changesInMs: d.getTime() - now.getTime() });

  if (active && !active.open) {
    const resumes = takesOrders(active.until)
      ? active.until
      : nextAt(hours.opens, active.until, region);
    return {
      open: false,
      reason: "paused",
      title: "We're not taking orders right now",
      detail: `Please try again ${formatResume(resumes.toISOString(), now, region)}.`,
      resumesAt: resumes.toISOString(),
      ...wait(resumes),
    };
  }
  if (takesOrders(now)) {
    const stops = nextAt(last, now, region);
    return {
      open: true,
      until: stops.toISOString(),
      extended: false,
      ...wait(stops),
    };
  }
  if (active) {
    // Kept open right up to opening time: carry on until the usual last order.
    const stops = takesOrders(active.until)
      ? nextAt(last, active.until, region)
      : active.until;
    return {
      open: true,
      until: stops.toISOString(),
      extended: true,
      ...wait(stops),
    };
  }
  const opens = nextAt(hours.opens, now, region);
  const stillServing = within(clockOf(now, region), last, hours.closes);
  return {
    open: false,
    reason: "closed",
    title:
      hours.lastOrder && hours.lastOrder !== hours.closes && stillServing
        ? "We've taken our last order for today"
        : "We're closed right now",
    detail: `Orders open ${formatResume(opens.toISOString(), now, region)}.`,
    resumesAt: opens.toISOString(),
    ...wait(opens),
  };
}

export type OrderingChange =
  /** Minutes, or null for the rest of today. */
  | { action: "pause"; minutes: number | null }
  | { action: "extend"; minutes: number }
  | { action: "reset" };

export function overrideFor(
  change: OrderingChange,
  hours: OpeningHours,
  now = new Date(),
  region = BRAND.region,
): OrderingOverride | null {
  if (change.action === "reset") return null;
  const until =
    change.minutes === null
      ? nextAt(hours.opens, now, region)
      : new Date(now.getTime() + change.minutes * MINUTE);
  return { open: change.action === "extend", until: until.toISOString() };
}

/** tolerant: if storage is down, go by the opening hours, so the menu still shows. */
export async function loadOrdering(
  store: Store,
  hours: OpeningHours,
  { tolerant = false }: { tolerant?: boolean } = {},
): Promise<OrderingStatus> {
  let override: OrderingOverride | null = null;
  try {
    override = await store.getOrderingOverride();
  } catch (e) {
    if (!tolerant) throw e;
    console.error("[ordering] storage unavailable, using opening hours", e);
  }
  return orderingStatus(hours, override);
}
