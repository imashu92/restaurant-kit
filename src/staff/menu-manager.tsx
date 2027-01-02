"use client";

import { useRef, useState } from "react";
import { FaCamera, FaPlus } from "react-icons/fa6";
import {
  choiceRule,
  isSoldOut,
  optionSoldOutKey,
  sizeSoldOutKey,
  startingPrice,
} from "../lib/choices";
import type { EditorMenu, MenuChangeInput } from "../lib/menu-edit";
import type { ChoiceList, MenuItem } from "../lib/menu-types";
import { formatMoney } from "../lib/money";
import { move } from "../lib/move";
import { DishImage } from "../ui/dish-art";
import { VegMark } from "../ui/veg-mark";
import { CategoryEditor } from "./category-editor";
import { ChoiceListForm } from "./choice-list-form";
import { DishForm } from "./dish-form";
import { AvailableSwitch, dishes, MoveButtons } from "./form-parts";

const TABS = ["Dishes", "Choices", "Categories"] as const;
const OFFLINE = "Could not save. Check your connection and try again.";
const SIGNED_OUT =
  "You have been signed out. Sign in again in another tab, then save here.";

type Form =
  | { kind: "dish"; item?: MenuItem; copy?: boolean; atPhoto?: boolean }
  | { kind: "list"; list?: ChoiceList };

/** Staff run the whole menu here: dishes, sizes, choices, photos, categories, and what is sold out. Customers see it at once. */
export function MenuManager({
  menu: initialMenu,
}: {
  /** `toEditorMenu(await loadMenu(getStore()))` */
  menu: EditorMenu;
}) {
  const [menu, setMenu] = useState(initialMenu);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Dishes");
  const [form, setForm] = useState<Form | null>(null);
  /** Dish ids while staff change the order. */
  const [order, setOrder] = useState<string[] | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  /** Switches that were tapped and aren't saved yet. */
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [unsavedCategories, setUnsavedCategories] = useState(false);
  /** The latest tap on each switch. */
  const taps = useRef<Record<string, object>>({});
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  /** One after the other: sent together, an earlier change could reach the server last and win. */
  function change(body: MenuChangeInput, done: string) {
    const result = queue.current.then(() => send(body, done));
    queue.current = result;
    return result;
  }

  async function send(body: MenuChangeInput, done: string) {
    setError("");
    setSaved("");
    const res = await fetch("/api/owner/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // Long enough for a photo on a slow connection.
      signal: AbortSignal.timeout(45_000),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (res?.status === 401) return SIGNED_OUT;
    if (!res?.ok || !data?.menu) return (data?.error as string) ?? OFFLINE;
    setMenu(data.menu);
    setSaved(done);
    return null;
  }

  async function setSoldOut(key: string, soldOut: boolean) {
    const tap = (taps.current[key] = {});
    setPending((p) => ({ ...p, [key]: soldOut }));
    const problem = await change({ action: "soldOut", key, soldOut }, "");
    // Tapped again meanwhile: keep showing that.
    if (taps.current[key] === tap)
      setPending((p) => {
        const next = { ...p };
        delete next[key];
        return next;
      });
    if (problem) setError(problem);
  }

  async function run(body: MenuChangeInput, done: string) {
    const problem = await change(body, done);
    if (problem) setError(problem);
    return !problem;
  }

  const toggle = (name: string, key: string, soldOut = false) => (
    <AvailableSwitch
      name={name}
      soldOut={pending[key] ?? soldOut}
      onChange={(next) => void setSoldOut(key, next)}
    />
  );
  const usedBy = (list: ChoiceList) =>
    menu.items.filter((i) => i.choices?.some((l) => l.id === list.id)).length;

  const items = order
    ? order.flatMap((id) => menu.items.find((i) => i.id === id) ?? [])
    : menu.items.filter((i) => !onlyMissing || !i.image);
  const missing = menu.items.filter((i) => !i.image).length;

  return (
    <div>
      <div role="tablist" className="mb-5 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "btn-primary !px-4" : "btn-outline !px-4"}
            onClick={() => {
              const unsaved =
                unsavedCategories ||
                order?.some((id, n) => id !== menu.items[n]?.id);
              if (unsaved && !confirm("Leave without saving your changes?"))
                return;
              setTab(t);
              setOrder(null);
              setSaved("");
              setError("");
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="sticky top-20 z-20 mb-4 rounded-lg bg-white p-3 text-sm font-medium text-primary-dark shadow ring-1 ring-primary/40"
        >
          {error}
        </p>
      )}
      {saved && (
        <p
          role="status"
          className="sticky top-20 z-20 mb-4 rounded-lg bg-white p-3 text-sm font-medium text-success shadow ring-1 ring-success/40"
        >
          {saved}
        </p>
      )}

      {tab === "Dishes" && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {order ? (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={async () => {
                    if (
                      await run(
                        {
                          action: "order",
                          ids: [...order, ...menu.removed.map((i) => i.id)],
                        },
                        "Saved the order. Customers see it now.",
                      )
                    )
                      setOrder(null);
                  }}
                >
                  Save the order
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setOrder(null)}
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setForm({ kind: "dish" })}
                >
                  <FaPlus size={12} aria-hidden /> Add a dish
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setSaved("");
                    setOnlyMissing(false);
                    setOrder(menu.items.map((i) => i.id));
                  }}
                >
                  Change the order
                </button>
                {(missing > 0 || onlyMissing) && (
                  <button
                    type="button"
                    aria-pressed={onlyMissing}
                    className={onlyMissing ? "btn-primary" : "btn-outline"}
                    onClick={() => setOnlyMissing(!onlyMissing)}
                  >
                    <FaCamera size={14} aria-hidden /> Missing photos ({missing}
                    )
                  </button>
                )}
              </>
            )}
          </div>

          {onlyMissing && !missing && (
            <p className="text-sm text-muted">Every dish has a photo.</p>
          )}
          {menu.categories.map((c) => {
            const list = items.filter((i) => i.category === c.id);
            if (!list.length) return null;
            return (
              <section key={c.id}>
                <h2 className="mb-2 font-display text-xl">{c.name}</h2>
                <ul className="card divide-y divide-line">
                  {list.map((i, n) => {
                    const { price, from } = startingPrice(i);
                    return (
                      <li key={i.id} className="p-3.5">
                        <div className="flex flex-wrap items-center gap-3">
                          {!order && (
                            <button
                              type="button"
                              className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-canvas-dark"
                              aria-label={`${i.image ? "Change the" : "Add a"} photo of ${i.name}`}
                              onClick={() =>
                                setForm({
                                  kind: "dish",
                                  item: i,
                                  atPhoto: true,
                                })
                              }
                            >
                              <DishImage item={i} sizes="64px" />
                            </button>
                          )}
                          <span className="min-w-0 flex-1 basis-40 wrap-anywhere">
                            <span className="block font-medium">
                              <VegMark
                                veg={i.veg}
                                className="mr-2 align-[-0.15em]"
                              />
                              {i.name}
                              {menu.edited.includes(i.id) && (
                                <span className="ml-2 rounded-full bg-accent/25 px-2 py-0.5 align-middle text-[11px] font-bold uppercase text-accent-ink">
                                  Edited
                                </span>
                              )}
                            </span>
                            <span className="text-sm font-semibold tabular-nums">
                              {from && "from "}
                              {formatMoney(price)}
                            </span>
                            {!i.image && (
                              <span className="ml-2 text-sm text-muted">
                                No photo
                              </span>
                            )}
                            {!i.soldOut && isSoldOut(i) && (
                              <span className="block text-sm text-primary">
                                Customers see it as sold out: something it needs
                                has run out.
                              </span>
                            )}
                          </span>
                          {order ? (
                            <MoveButtons
                              name={i.name}
                              first={n === 0}
                              last={n === list.length - 1}
                              onMove={(by) =>
                                setOrder(
                                  move(
                                    order,
                                    order.indexOf(i.id),
                                    order.indexOf(list[n + by].id),
                                  ),
                                )
                              }
                            />
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setForm({ kind: "dish", item: i })
                                }
                                className="btn-outline"
                                aria-label={`Edit ${i.name}`}
                              >
                                Edit
                              </button>
                              {toggle(i.name, i.id, i.soldOut)}
                            </>
                          )}
                        </div>
                        {!order && i.sizes && (
                          <ul className="mt-2 border-l-2 border-line pl-3">
                            {i.sizes.map((s) => (
                              <li
                                key={s.id}
                                className="flex items-center justify-between gap-3 text-sm"
                              >
                                <span className="min-w-0">
                                  {s.name}{" "}
                                  <span className="tabular-nums text-muted">
                                    {formatMoney(s.price)}
                                  </span>
                                </span>
                                {toggle(
                                  `${i.name}, ${s.name}`,
                                  sizeSoldOutKey(i.id, s.id),
                                  s.soldOut,
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          {menu.removed.length > 0 && !order && (
            <section>
              <h2 className="mb-2 font-display text-xl">Removed dishes</h2>
              <ul className="card divide-y divide-line">
                {menu.removed.map((i) => (
                  <li
                    key={i.id}
                    className="flex items-center justify-between gap-3 p-3.5"
                  >
                    <span className="min-w-0">{i.name}</span>
                    <button
                      type="button"
                      className="btn-outline shrink-0"
                      aria-label={`Bring back ${i.name}`}
                      onClick={() =>
                        void run(
                          { action: "bringBack", id: i.id },
                          `“${i.name}” is back on the menu.`,
                        )
                      }
                    >
                      Bring back
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {tab === "Choices" && (
        <div className="space-y-6">
          <p className="text-sm text-muted">
            Extras, spice levels, sides: make a list once and use it on as many
            dishes as you like.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setForm({ kind: "list" })}
          >
            <FaPlus size={12} aria-hidden /> Add a list
          </button>
          {menu.lists.map((l) => (
            <section key={l.id} className="card p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-xl">{l.name}</h2>
                  <p className="text-sm text-muted">
                    {choiceRule(l)} · on {dishes(usedBy(l))}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-outline shrink-0"
                  aria-label={`Edit ${l.name}`}
                  onClick={() => setForm({ kind: "list", list: l })}
                >
                  Edit
                </button>
              </div>
              <ul className="mt-2">
                {l.options.map((o) => (
                  <li
                    key={o.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <VegMark veg={o.veg} />
                      <span className="min-w-0">
                        {o.name}{" "}
                        {o.price > 0 && (
                          <span className="tabular-nums text-muted">
                            +{formatMoney(o.price)}
                          </span>
                        )}
                      </span>
                    </span>
                    {toggle(
                      `${l.name}, ${o.name}`,
                      optionSoldOutKey(l.id, o.id),
                      o.soldOut,
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {tab === "Categories" && (
        // A new key after each save: the draft starts again from what was stored.
        <CategoryEditor
          key={JSON.stringify(menu.categories)}
          menu={menu}
          onChange={change}
          onDraft={setUnsavedCategories}
        />
      )}

      {form?.kind === "dish" && (
        <DishForm
          key={`${form.item?.id}-${form.copy}`}
          menu={menu}
          item={form.item}
          copy={form.copy}
          atPhoto={form.atPhoto}
          onChange={change}
          onCopy={(item) => setForm({ kind: "dish", item, copy: true })}
          onClose={() => setForm(null)}
        />
      )}
      {form?.kind === "list" && (
        <ChoiceListForm
          list={form.list}
          usedBy={form.list ? usedBy(form.list) : 0}
          onChange={change}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
