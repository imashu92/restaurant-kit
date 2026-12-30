import { BRAND } from "@brand/config";
import type { BulkSettings } from "./brand";
import type { MenuItem } from "./menu-types";

/** Advance ordering and the bulk rule. All times are the restaurant's, whatever the customer's phone is set to. */
const HOUR = 60 * 60 * 1000;

export const countPacks = (
  lines: { item: Pick<MenuItem, "pack"> | undefined; qty: number }[],
) => lines.reduce((n, l) => n + (l.item?.pack ? l.qty : 0), 0);

export const isBulk = (packs: number, bulk: BulkSettings | null) =>
  !!bulk && packs >= bulk.minPacks;

/** A moment as a date-time field shows it, on the restaurant's clock: "2027-01-02T19:30". */
export function toLocalInput(d: Date, { timeZone } = BRAND.region): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/**
 * The moment a date-time field value means on the restaurant's clock. Null if there is no such time: 31 February, or
 * the hour skipped when clocks go forward.
 */
export function parseLocalTime(
  value: string,
  region = BRAND.region,
): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const asUtc = Date.parse(`${value}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  const offsetAt = (t: number) =>
    Date.parse(`${toLocalInput(new Date(t), region)}:00Z`) - t;
  // The offset can differ between the first guess and the real moment around a clock change, so try both.
  for (const guess of [asUtc, asUtc - offsetAt(asUtc)]) {
    const d = new Date(asUtc - offsetAt(guess));
    if (toLocalInput(d, region) === value) return d;
  }
  return null;
}

/** The first moment a customer may choose. */
export const earliestTime = (
  now: Date,
  packs: number,
  bulk: BulkSettings,
): Date =>
  new Date(now.getTime() + (isBulk(packs, bulk) ? bulk.leadHours : 1) * HOUR);

/** Why the chosen time can't be accepted, in words for the customer; null when it is fine. */
export function scheduleProblem(
  when: Date | null,
  packs: number,
  bulk: BulkSettings | null,
  hours: { opens: string; closes: string },
  now = new Date(),
): string | null {
  if (!bulk) return null;
  const big = isBulk(packs, bulk);
  if (!when)
    return big
      ? `Orders of ${bulk.minPacks} or more ${bulk.unit.many} need a date and time.`
      : null;
  if (when < earliestTime(now, packs, bulk))
    return big
      ? `Bulk orders need at least ${bulk.leadHours} hours' notice. Please pick a later time or call us.`
      : "Please pick a time at least an hour from now, or leave it empty.";
  if (when.getTime() > now.getTime() + bulk.maxDaysAhead * 24 * HOUR)
    return `We take orders up to ${bulk.maxDaysAhead} days ahead.`;
  const clock = toLocalInput(when).slice(11);
  // Closing time after midnight ("18:00" to "01:00"): open late in the evening and in the first hours of the day.
  const open =
    hours.opens <= hours.closes
      ? clock >= hours.opens && clock <= hours.closes
      : clock >= hours.opens || clock <= hours.closes;
  if (!open)
    return `Please pick a time between ${hours.opens} and ${hours.closes}.`;
  return null;
}

export const formatWhen = (iso: string, region = BRAND.region) =>
  new Date(iso).toLocaleString(region.locale, {
    timeZone: region.timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
