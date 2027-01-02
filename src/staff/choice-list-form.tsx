"use client";

import { useState } from "react";
import { FaPlus } from "react-icons/fa6";
import { BRAND } from "@brand/config";
import { choiceRule } from "../lib/choices";
import type { ChoiceList } from "../lib/menu-types";
import { CURRENCY_SYMBOL, priceFromInput, priceToInput } from "../lib/money";
import { Sheet, SheetBody, SheetFooter } from "../ui/sheet";
import type { Change } from "./dish-form";
import {
  Check,
  dishes,
  Field,
  Problem,
  RemoveButton,
  replaceAt,
} from "./form-parts";

interface OptionDraft {
  id?: string;
  name: string;
  price: string;
  veg: boolean;
}
const NEW_OPTION: OptionDraft = { name: "", price: "", veg: true };

/** One choice list: its options, and how many of them a customer picks. */
export function ChoiceListForm({
  list,
  usedBy,
  onChange,
  onClose,
}: {
  /** Left out: a new list. */
  list?: ChoiceList;
  /** How many dishes on the menu have it. */
  usedBy: number;
  onChange: Change;
  onClose: () => void;
}) {
  const [start] = useState(() => ({
    name: list?.name ?? "",
    min: String(list?.min ?? 0),
    max: String(list?.max ?? 1),
    options: list?.options.map((o): OptionDraft => ({
      id: o.id,
      name: o.name,
      price: o.price ? priceToInput(o.price, BRAND.region) : "",
      veg: o.veg,
    })) ?? [NEW_OPTION],
  }));
  const [draft, setDraft] = useState(start);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (change: Partial<typeof draft>) =>
    setDraft((d) => ({ ...d, ...change }));
  const setOption = (i: number, change: Partial<OptionDraft>) =>
    set({ options: replaceAt(draft.options, i, change) });
  const changed = JSON.stringify(draft) !== JSON.stringify(start);

  async function run(...args: Parameters<Change>) {
    setBusy(true);
    setError("");
    const problem = await onChange(...args);
    setBusy(false);
    if (problem) setError(problem);
    else onClose();
  }

  function save() {
    const options = draft.options.map((o) => ({
      ...o,
      price: o.price ? priceFromInput(o.price, BRAND.region) : 0,
    }));
    if (options.some((o) => o.price === null))
      return setError("Check the extra prices.");
    return run(
      {
        action: "list",
        id: list?.id,
        list: {
          name: draft.name,
          min: Number(draft.min),
          max: Number(draft.max),
          options: options.map((o) => ({ ...o, price: o.price! })),
        },
      },
      `Saved “${draft.name.trim()}”.${usedBy ? ` It changed on ${dishes(usedBy)}.` : " Now tick it on the dishes that need it."}`,
    );
  }

  return (
    <Sheet
      open
      onClose={() =>
        (!changed || confirm("Close without saving your changes?")) && onClose()
      }
      label={list ? `Edit ${list.name}` : "New choice list"}
      title={list ? "Edit choices" : "New choices"}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <SheetBody className="space-y-5 py-5">
          {usedBy > 0 && (
            <p className="rounded-lg bg-accent/25 p-3 text-sm">
              {dishes(usedBy)} {usedBy === 1 ? "has" : "have"} this list.
              Changes apply to {usedBy === 1 ? "it" : "all of them"}.
            </p>
          )}
          <Field label="Name" hint="Customers see it above the options.">
            <input
              className="field mt-1"
              value={draft.name}
              placeholder="Extras"
              onChange={(e) => set({ name: e.target.value })}
              minLength={2}
              maxLength={40}
              required
            />
          </Field>
          <fieldset>
            <legend className="text-sm font-medium">
              How many can a customer pick?
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Field label="At least">
                <input
                  className="field mt-1"
                  type="number"
                  min={0}
                  max={40}
                  value={draft.min}
                  onChange={(e) => set({ min: e.target.value })}
                  required
                />
              </Field>
              <Field label="At most">
                <input
                  className="field mt-1"
                  type="number"
                  min={1}
                  max={40}
                  value={draft.max}
                  onChange={(e) => set({ max: e.target.value })}
                  required
                />
              </Field>
            </div>
            <p className="mt-1 text-sm text-muted">
              Customers read: “
              {choiceRule({
                id: "",
                name: "",
                min: Number(draft.min),
                max: Number(draft.max),
                options: draft.options.map((o) => ({
                  id: "",
                  name: o.name,
                  price: 0,
                  veg: o.veg,
                })),
              })}
              ”
            </p>
          </fieldset>
          <fieldset className="space-y-4">
            <legend className="text-sm font-medium">Options</legend>
            {draft.options.map((o, i) => (
              <div key={i}>
                <div className="flex items-end gap-2">
                  <Field label="Option" className="min-w-0 flex-1">
                    <input
                      className="field mt-1"
                      value={o.name}
                      onChange={(e) => setOption(i, { name: e.target.value })}
                      maxLength={40}
                      required
                    />
                  </Field>
                  <Field label={`Extra (${CURRENCY_SYMBOL})`} className="w-24">
                    <input
                      className="field mt-1"
                      value={o.price}
                      placeholder="0"
                      onChange={(e) =>
                        setOption(i, {
                          price: e.target.value.replace(/[^\d.]/g, ""),
                        })
                      }
                      inputMode="decimal"
                    />
                  </Field>
                  <RemoveButton
                    name={o.name || "this option"}
                    onClick={() =>
                      set({ options: draft.options.filter((_, j) => j !== i) })
                    }
                  />
                </div>
                {BRAND.vegMarks !== false && (
                  <Check
                    checked={o.veg}
                    onChange={(e) => setOption(i, { veg: e.target.checked })}
                  >
                    Veg
                  </Check>
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => set({ options: [...draft.options, NEW_OPTION] })}
            >
              <FaPlus size={12} aria-hidden /> Add an option
            </button>
          </fieldset>
          {list && (
            <div className="border-t border-line pt-4">
              <button
                type="button"
                className="btn-ghost text-primary"
                disabled={busy}
                onClick={() =>
                  confirm(
                    `Remove “${list.name}”?${usedBy ? ` It disappears from ${dishes(usedBy)}.` : ""} This can't be undone.`,
                  ) &&
                  void run(
                    { action: "removeList", id: list.id },
                    `Removed “${list.name}”.`,
                  )
                }
              >
                Remove this list
              </button>
            </div>
          )}
        </SheetBody>
        <SheetFooter className="space-y-3">
          <Problem>{error}</Problem>
          <button className="btn-primary w-full !min-h-12" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </SheetFooter>
      </form>
    </Sheet>
  );
}
