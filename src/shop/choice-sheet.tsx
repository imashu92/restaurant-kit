"use client";

import { useRef, useState } from "react";
import {
  choiceRule,
  optionKey,
  priceLine,
  startingPrice,
  type Selection,
} from "../lib/choices";
import type { ChoiceList, MenuItem } from "../lib/menu-types";
import { formatMoney } from "../lib/money";
import { Sheet, SheetBody, SheetFooter } from "../ui/sheet";
import { VegMark } from "../ui/veg-mark";

/** One size or option. Tapping anywhere on the row picks it. */
function Choice({
  soldOut,
  price,
  veg,
  children,
  ...input
}: {
  soldOut?: boolean;
  price: string;
  veg?: boolean;
  children: React.ReactNode;
} & React.ComponentProps<"input">) {
  const off = soldOut || input.disabled;
  return (
    <label
      className={`flex min-h-12 items-center gap-3 py-2 ${off ? "text-muted" : "cursor-pointer"}`}
    >
      <input
        {...input}
        disabled={off}
        className="size-5 shrink-0 accent-primary"
      />
      {veg !== undefined && <VegMark veg={veg} />}
      <span className="min-w-0 flex-1 font-medium">{children}</span>
      <span className="shrink-0 tabular-nums">
        {soldOut ? "Sold out" : price}
      </span>
    </label>
  );
}

const group = "border-b border-line pb-3 last:border-b-0";
// Padding on a fieldset goes below its legend, so the space above has to be the legend's.
const legend = "pt-4 font-display text-lg leading-tight";

/** Asks for a dish's size and choices before it goes into the cart. `AddToCart` opens it when a dish needs it. */
export function ChoiceSheet({
  item,
  open,
  vegOnly = false,
  onClose,
  onAdd,
}: {
  item: MenuItem;
  open: boolean;
  /** Leaves out non-veg options. */
  vegOnly?: boolean;
  onClose: () => void;
  /** Called once everything required is picked. */
  onAdd: (selection: Selection) => void;
}) {
  const [size, setSize] = useState<string>();
  const [options, setOptions] = useState<string[]>([]);
  const body = useRef<HTMLDivElement>(null);

  const start = startingPrice(item);
  const line = priceLine(item, { size, options });
  const { problem } = line;
  const sizePending = !!item.sizes?.length && !size;

  function toggle(list: ChoiceList, key: string, on: boolean) {
    setOptions((all) => {
      const rest = all.filter((k) => k !== key);
      if (!on) return rest;
      // Picking another one from a list of one replaces the first.
      return list.max === 1
        ? [...rest.filter((k) => !k.startsWith(optionKey(list.id, ""))), key]
        : [...rest, key];
    });
  }

  function submit() {
    if (!problem) return onAdd({ size, options });
    // Take the customer to what is missing.
    const missing = body.current?.querySelector<HTMLElement>(
      `[data-group="${CSS.escape(problem.missing ?? "")}"]`,
    );
    missing?.scrollIntoView({ block: "nearest" });
    missing
      ?.querySelector<HTMLInputElement>("input:not(:disabled, :checked)")
      ?.focus();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={`Choices for ${item.name}`}
      title={item.name}
    >
      <SheetBody>
        <div ref={body}>
          {!!item.sizes?.length && (
            <fieldset className={group} data-group="size">
              <legend className={legend}>Size</legend>
              <p className="text-sm text-muted">Choose one</p>
              {item.sizes.map((s) => (
                <Choice
                  key={s.id}
                  type="radio"
                  name={`size-${item.id}`}
                  checked={size === s.id}
                  onChange={() => setSize(s.id)}
                  soldOut={s.soldOut}
                  price={formatMoney(s.price)}
                >
                  {s.name}
                </Choice>
              ))}
            </fieldset>
          )}
          {item.choices?.map((list) => {
            const veg = list.options.filter((o) => o.veg);
            // A required list with too few veg options is shown whole: hiding them would make the dish impossible to order.
            const shown =
              vegOnly && veg.length >= list.min ? veg : list.options;
            if (!shown.length) return null;
            const picked = list.options.filter((o) =>
              options.includes(optionKey(list.id, o.id)),
            ).length;
            const radio = list.min === 1 && list.max === 1;
            return (
              <fieldset key={list.id} className={group} data-group={list.id}>
                <legend className={legend}>{list.name}</legend>
                <p className="text-sm text-muted">{choiceRule(list)}</p>
                {shown.map((o) => {
                  const key = optionKey(list.id, o.id);
                  const checked = options.includes(key);
                  return (
                    <Choice
                      key={o.id}
                      type={radio ? "radio" : "checkbox"}
                      name={`${list.id}-${item.id}`}
                      checked={checked}
                      onChange={(e) => toggle(list, key, e.target.checked)}
                      disabled={!checked && list.max > 1 && picked >= list.max}
                      soldOut={o.soldOut}
                      veg={o.veg}
                      price={o.price ? `+${formatMoney(o.price)}` : ""}
                    >
                      {o.name}
                    </Choice>
                  );
                })}
              </fieldset>
            );
          })}
        </div>
      </SheetBody>
      <SheetFooter className="flex items-center gap-4">
        <p className="shrink-0 leading-tight" aria-live="polite">
          <span className="block text-xs text-muted">
            {sizePending && start.from ? "From" : "Total"}
          </span>
          <span className="text-xl font-bold tabular-nums">
            {formatMoney(sizePending ? start.price : line.unitPrice)}
          </span>
        </p>
        <button
          type="button"
          onClick={submit}
          className={`${problem ? "btn-outline" : "btn-primary"} !min-h-12 min-w-0 flex-1 !whitespace-normal text-base leading-tight`}
        >
          {problem?.message ?? "Add to cart"}
        </button>
      </SheetFooter>
    </Sheet>
  );
}
