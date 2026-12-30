import type { BulkSettings } from "./brand";
import type { MenuItem } from "./menu-types";

/** Advance ordering and the bulk rule. All times are Indian Standard Time, whatever the phone is set to. */
const HOUR = 60 * 60 * 1000;
const IST_OFFSET = 5.5 * HOUR;

export const countBuckets = (
  lines: { item: Pick<MenuItem, "bucket"> | undefined; qty: number }[],
) => lines.reduce((n, l) => n + (l.item?.bucket ? l.qty : 0), 0);

export const isBulk = (buckets: number, bulk: BulkSettings | null) =>
  !!bulk && buckets >= bulk.minBuckets;

/** "2027-01-02T19:30" as typed in a date-time field, read as IST. Null if it isn't a real date. */
export function parseLocalTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+05:30`);
  // The round trip rejects dates like 31 February, which Date would otherwise move to March.
  return Number.isNaN(d.getTime()) || toLocalInput(d) !== value ? null : d;
}

export const toLocalInput = (d: Date) =>
  new Date(d.getTime() + IST_OFFSET).toISOString().slice(0, 16);

/** The first moment a customer may choose. */
export const earliestTime = (
  now: Date,
  buckets: number,
  bulk: BulkSettings,
): Date =>
  new Date(now.getTime() + (isBulk(buckets, bulk) ? bulk.leadHours : 1) * HOUR);

/** Why the chosen time can't be accepted, in words for the customer; null when it is fine. */
export function scheduleProblem(
  when: Date | null,
  buckets: number,
  bulk: BulkSettings | null,
  hours: { opens: string; closes: string },
  now = new Date(),
): string | null {
  if (!bulk) return null;
  const big = isBulk(buckets, bulk);
  if (!when)
    return big
      ? `Orders of ${bulk.minBuckets} or more buckets need a date and time.`
      : null;
  if (when < earliestTime(now, buckets, bulk))
    return big
      ? `Bulk orders need at least ${bulk.leadHours} hours' notice. Please pick a later time or call us.`
      : "Please pick a time at least an hour from now, or leave it empty.";
  if (when.getTime() > now.getTime() + bulk.maxDaysAhead * 24 * HOUR)
    return `We take orders up to ${bulk.maxDaysAhead} days ahead.`;
  const clock = toLocalInput(when).slice(11);
  if (clock < hours.opens || clock > hours.closes)
    return `Please pick a time between ${hours.opens} and ${hours.closes}.`;
  return null;
}

export const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
