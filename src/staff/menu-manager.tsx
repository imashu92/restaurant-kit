"use client";

import { useState } from "react";
import { BRAND } from "@brand/config";
import { CATEGORIES } from "@brand/menu";
import type { MenuItem } from "../lib/menu-types";
import { VegMark } from "../ui/veg-mark";
import {
  CURRENCY_SYMBOL,
  formatMoney,
  priceFromInput,
  priceToInput,
} from "../lib/money";

type Draft = { name: string; description: string; price: string };

/** Staff change names, descriptions and prices, and switch dishes to sold out. Customers see it at once. */
export function MenuManager({
  items: initialItems,
  defaults,
  initialSoldOut,
  initialEdited,
}: {
  /** The dishes as customers see them now. */
  items: MenuItem[];
  /** The dishes from `menu.ts`, for "Restore original". */
  defaults: MenuItem[];
  /** Ids of sold-out dishes. */
  initialSoldOut: string[];
  /** Ids of dishes staff have changed. */
  initialEdited: string[];
}) {
  const [items, setItems] = useState(initialItems);
  const [soldOut, setSoldOut] = useState(new Set(initialSoldOut));
  const [edited, setEdited] = useState(new Set(initialEdited));
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({
    name: "",
    description: "",
    price: "",
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  async function patch(body: object) {
    const res = await fetch("/api/owner/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (res?.ok) return null;
    const data = await res?.json().catch(() => ({}));
    return (
      (data?.error as string) ??
      "Could not save. Check your connection and try again."
    );
  }

  async function toggle(id: string, next: boolean) {
    setError("");
    const prev = soldOut;
    setSoldOut((s) => {
      const n = new Set(s);
      if (next) n.add(id);
      else n.delete(id);
      return n;
    });
    const err = await patch({ itemId: id, soldOut: next });
    if (err) {
      setSoldOut(prev);
      setError(err);
    }
  }

  function startEdit(item: MenuItem) {
    setError("");
    setSaved("");
    setEditing(item.id);
    setDraft({
      name: item.name,
      description: item.description,
      price: priceToInput(item.price, BRAND.region),
    });
  }

  async function save(item: MenuItem) {
    const price = priceFromInput(draft.price, BRAND.region);
    const max = 10_000 * 10 ** BRAND.region.priceDecimals;
    if (price === null || price < 1 || price > max) {
      return setError(
        `Enter a price up to ${formatMoney(max)}${BRAND.region.priceDecimals ? "" : ", without decimals"}.`,
      );
    }
    setBusy(true);
    setError("");
    const edit = { name: draft.name, description: draft.description, price };
    const err = await patch({ itemId: item.id, edit });
    setBusy(false);
    if (err) return setError(err);
    const base = defaults.find((d) => d.id === item.id)!;
    const next = {
      ...item,
      name: draft.name.trim(),
      description: draft.description.trim(),
      price,
    };
    setItems((all) => all.map((i) => (i.id === item.id ? next : i)));
    setEdited((s) => {
      const n = new Set(s);
      const same =
        next.name === base.name &&
        next.description === base.description &&
        next.price === base.price;
      if (same) n.delete(item.id);
      else n.add(item.id);
      return n;
    });
    setEditing(null);
    setSaved(`Saved “${next.name}”. Customers see it now.`);
  }

  async function reset(item: MenuItem) {
    if (
      !confirm(
        `Restore “${item.name}” to its original name, description and price?`,
      )
    )
      return;
    setBusy(true);
    const err = await patch({ itemId: item.id, reset: true });
    setBusy(false);
    if (err) return setError(err);
    const base = defaults.find((d) => d.id === item.id)!;
    setItems((all) =>
      all.map((i) =>
        i.id === item.id
          ? {
              ...i,
              name: base.name,
              description: base.description,
              price: base.price,
            }
          : i,
      ),
    );
    setEdited((s) => {
      const n = new Set(s);
      n.delete(item.id);
      return n;
    });
    setEditing(null);
    setSaved(`Restored “${base.name}”.`);
  }

  return (
    <div className="space-y-6">
      {error && (
        <p
          role="alert"
          className="sticky top-20 z-20 rounded-lg bg-primary/10 p-3 shadow text-sm font-medium text-primary-dark"
        >
          {error}
        </p>
      )}
      {saved && (
        <p
          role="status"
          className="sticky top-20 z-20 rounded-lg bg-success/10 p-3 shadow text-sm font-medium text-success"
        >
          {saved}
        </p>
      )}
      {CATEGORIES.map((c) => (
        <section key={c.id}>
          <h2 className="mb-2 font-display text-xl">{c.name}</h2>
          <ul className="card divide-y divide-line">
            {items
              .filter((i) => i.category === c.id)
              .map((i) => {
                const out = soldOut.has(i.id);
                const isEditing = editing === i.id;
                return (
                  <li key={i.id} className="p-3.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <VegMark veg={i.veg} />
                      <span className="min-w-0 flex-1 basis-40">
                        <span className="block font-medium">
                          {i.name}
                          {edited.has(i.id) && (
                            <span className="ml-2 rounded-full bg-accent/25 px-2 py-0.5 align-middle text-[11px] font-bold uppercase text-accent-ink">
                              Edited
                            </span>
                          )}
                        </span>
                        <span className="text-sm font-semibold tabular-nums">
                          {formatMoney(i.price)}
                        </span>
                      </span>
                      <button
                        onClick={() =>
                          isEditing ? setEditing(null) : startEdit(i)
                        }
                        className="btn-outline"
                        aria-expanded={isEditing}
                      >
                        {isEditing ? "Cancel" : "Edit"}
                      </button>
                      <button
                        role="switch"
                        aria-checked={!out}
                        aria-label={`${i.name} available`}
                        onClick={() => toggle(i.id, !out)}
                        className="grid h-11 w-14 shrink-0 place-items-center"
                      >
                        <span
                          className={`relative h-8 w-14 rounded-full transition ${out ? "bg-line" : "bg-success"}`}
                        >
                          <span
                            className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${out ? "left-1" : "left-7"}`}
                          />
                        </span>
                      </button>
                      <span
                        className={`w-16 text-xs font-bold uppercase ${out ? "text-primary" : "text-success"}`}
                      >
                        {out ? "Sold out" : "Available"}
                      </span>
                    </div>

                    {isEditing && (
                      <form
                        className="mt-4 grid gap-3 rounded-xl bg-canvas-dark/60 p-4 sm:grid-cols-[1fr_8rem]"
                        onSubmit={(e) => {
                          e.preventDefault();
                          save(i);
                        }}
                      >
                        <label className="block">
                          <span className="text-sm font-medium">Dish name</span>
                          <input
                            className="field mt-1"
                            value={draft.name}
                            onChange={(e) =>
                              setDraft({ ...draft, name: e.target.value })
                            }
                            minLength={2}
                            maxLength={60}
                            required
                          />
                        </label>
                        <label className="block">
                          <span className="text-sm font-medium">
                            Price ({CURRENCY_SYMBOL})
                          </span>
                          <input
                            className="field mt-1"
                            value={draft.price}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                price: e.target.value.replace(/[^\d.]/g, ""),
                              })
                            }
                            inputMode="decimal"
                            required
                          />
                        </label>
                        <label className="block sm:col-span-2">
                          <span className="text-sm font-medium">
                            Description
                          </span>
                          <textarea
                            className="field mt-1 py-2.5"
                            rows={2}
                            value={draft.description}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                description: e.target.value,
                              })
                            }
                            minLength={5}
                            maxLength={200}
                            required
                          />
                        </label>
                        <div className="flex flex-wrap gap-2 sm:col-span-2">
                          <button className="btn-primary" disabled={busy}>
                            {busy ? "Saving…" : "Save changes"}
                          </button>
                          {edited.has(i.id) && (
                            <button
                              type="button"
                              className="btn-ghost text-primary"
                              disabled={busy}
                              onClick={() => reset(i)}
                            >
                              Restore original
                            </button>
                          )}
                        </div>
                      </form>
                    )}
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
