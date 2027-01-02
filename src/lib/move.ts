/** A copy of the list with the entry at `from` in place `to`. */
export function move<T>(all: readonly T[], from: number, to: number): T[] {
  const next = [...all];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
