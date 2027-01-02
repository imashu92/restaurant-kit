import { useEffect } from "react";
import { FaArrowDown, FaArrowUp, FaXmark } from "react-icons/fa6";

/** Pieces the menu editor's forms share. */

/** Lets the browser ask before staff leave or reload the page with unsaved work. */
export function useUnsaved(changed: boolean) {
  useEffect(() => {
    if (!changed) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", ask);
    return () => removeEventListener("beforeunload", ask);
  }, [changed]);
}

export function Field({
  label,
  hint,
  className = "",
  children,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
  /** One input, select or textarea. */
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

/** A checkbox whose whole row can be tapped. */
export function Check({
  children,
  ...input
}: React.ComponentProps<"input"> & { children: React.ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        {...input}
        className="size-5 shrink-0 accent-primary"
      />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

/** On: customers can order it. */
export function AvailableSwitch({
  name,
  soldOut,
  onChange,
}: {
  name: string;
  soldOut: boolean;
  onChange: (soldOut: boolean) => void;
}) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={!soldOut}
        aria-label={`${name} available`}
        onClick={() => onChange(!soldOut)}
        className="grid h-11 w-14 shrink-0 place-items-center"
      >
        <span
          className={`relative h-8 w-14 rounded-full transition ${soldOut ? "bg-line" : "bg-success"}`}
        >
          <span
            className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${soldOut ? "left-1" : "left-7"}`}
          />
        </span>
      </button>
      <span
        className={`w-16 text-xs font-bold uppercase ${soldOut ? "text-primary" : "text-success"}`}
      >
        {soldOut ? "Sold out" : "Available"}
      </span>
    </span>
  );
}

const square = "btn-ghost size-11 shrink-0 !px-0";

/** Swaps an entry with the one before or after it. */
export function MoveButtons({
  name,
  first,
  last,
  onMove,
}: {
  name: string;
  first: boolean;
  last: boolean;
  onMove: (by: -1 | 1) => void;
}) {
  return (
    <span className="flex shrink-0">
      <button
        type="button"
        className={square}
        aria-label={`Move ${name} up`}
        disabled={first}
        onClick={() => onMove(-1)}
      >
        <FaArrowUp aria-hidden />
      </button>
      <button
        type="button"
        className={square}
        aria-label={`Move ${name} down`}
        disabled={last}
        onClick={() => onMove(1)}
      >
        <FaArrowDown aria-hidden />
      </button>
    </span>
  );
}

export const RemoveButton = ({
  name,
  onClick,
}: {
  name: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={square}
    aria-label={`Remove ${name}`}
    onClick={onClick}
  >
    <FaXmark aria-hidden />
  </button>
);

export const Problem = ({ children }: { children: string }) =>
  children ? (
    <p
      role="alert"
      className="rounded-lg bg-primary/10 p-3 text-sm font-medium text-primary-dark"
    >
      {children}
    </p>
  ) : null;

/** A copy of the list with one entry replaced. */
export const replaceAt = <T,>(all: T[], index: number, change: Partial<T>) =>
  all.map((x, i) => (i === index ? { ...x, ...change } : x));

/** "1 dish", "3 dishes". */
export const dishes = (n: number) => (n === 1 ? "1 dish" : `${n} dishes`);
