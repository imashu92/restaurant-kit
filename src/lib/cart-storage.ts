import { lineKey, type Selection } from "./choices";

/** One line of the cart as it is kept on the customer's phone. Prices are never kept: they come from the menu. */
export interface SavedLine extends Selection {
  itemId: string;
  qty: number;
  /** To say what it was if the dish leaves the menu. */
  name?: string;
}
export interface SavedCart {
  lines: SavedLine[];
  table: string | null;
}

const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};
const text = (v: unknown) => (typeof v === "string" ? v : undefined);

/** Reads what was saved, by this version or by 0.4 and older, which kept `{ items: { dishId: quantity } }`. */
export function readCart(json: string | null): SavedCart {
  let saved: Record<string, unknown> = {};
  try {
    saved = record(JSON.parse(json ?? "{}"));
  } catch {
    /* corrupted storage: start fresh */
  }
  const entries: unknown[] = Array.isArray(saved.lines)
    ? saved.lines
    : Object.entries(record(saved.items)).map(([itemId, qty]) => ({
        itemId,
        qty,
      }));
  const lines = new Map<string, SavedLine>();
  for (const entry of entries) {
    const { itemId, qty, size, options, name } = record(entry);
    if (typeof itemId !== "string" || !Number.isInteger(qty)) continue;
    if ((qty as number) < 1) continue;
    const line: SavedLine = {
      itemId,
      qty: qty as number,
      ...(text(size) && { size: text(size) }),
      ...(Array.isArray(options) &&
        options.length && { options: options.filter((o) => text(o)) }),
      ...(text(name) && { name: text(name) }),
    };
    lines.set(lineKey(itemId, line), line);
  }
  return { lines: [...lines.values()], table: text(saved.table) ?? null };
}

/** Sets how many of one line there are. 0 removes it. All lines of a dish together stay within `max`. */
export function setLine(
  lines: SavedLine[],
  line: Omit<SavedLine, "qty">,
  wanted: number,
  max: number,
): SavedLine[] {
  const key = lineKey(line.itemId, line);
  const isIt = (l: SavedLine) => lineKey(l.itemId, l) === key;
  const others = lines.reduce(
    (n, l) => n + (l.itemId === line.itemId && !isIt(l) ? l.qty : 0),
    0,
  );
  const qty = Math.min(Math.max(Math.floor(wanted) || 0, 0), max - others);
  if (qty <= 0) return lines.filter((l) => !isIt(l));
  return lines.some(isIt)
    ? lines.map((l) => (isIt(l) ? { ...l, qty } : l))
    : [...lines, { ...line, qty }];
}
