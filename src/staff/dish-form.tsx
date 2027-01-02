"use client";

import { useEffect, useRef, useState } from "react";
import { FaCamera, FaImage, FaPlus } from "react-icons/fa6";
import { BRAND } from "@brand/config";
import type { DishInput, EditorMenu, MenuChangeInput } from "../lib/menu-edit";
import {
  DISH_ART,
  DISH_TAGS,
  type DishArt,
  type DishTag,
  type MenuItem,
} from "../lib/menu-types";
import { CURRENCY_SYMBOL, priceFromInput, priceToInput } from "../lib/money";
import { DishImage } from "../ui/dish-art";
import { Sheet, SheetBody, SheetFooter } from "../ui/sheet";
import {
  Check,
  Field,
  Problem,
  RemoveButton,
  replaceAt,
  useUnsaved,
} from "./form-parts";
import { shrinkPhoto } from "./shrink-photo";

/** Makes a change on the server. Gives what went wrong, or null. */
export type Change = (
  change: MenuChangeInput,
  done: string,
) => Promise<string | null>;

const priceText = (n: number) => priceToInput(n, BRAND.region);
const SPICE = ["Not spicy", "Mild", "Medium", "Hot"];

function toDraft(item: MenuItem | undefined, category: string) {
  return {
    name: item?.name ?? "",
    description: item?.description ?? "",
    category: item?.category ?? category,
    price: item ? priceText(item.price) : "",
    sized: !!item?.sizes?.length,
    sizes: (item?.sizes ?? []).map(
      (s): { id?: string; name: string; price: string } => ({
        id: s.id,
        name: s.name,
        price: priceText(s.price),
      }),
    ),
    /** Empty: not picked yet. Nobody should get a dish as vegetarian because a field was overlooked. */
    veg: item ? (item.veg ? "veg" : "non-veg") : "",
    spice: item?.spice ?? 0,
    serves: item?.serves ?? "",
    tag: (item?.tag ?? "") as DishTag | "",
    image: item?.image ?? "",
    /** A new photo as a data URL. */
    photo: "",
    art: item?.art ?? DISH_ART[0],
    choices: (item?.choices ?? []).map((l) => l.id),
    packed: !!item?.pack,
    pack: {
      dish: item?.pack?.dish ?? "",
      size: item?.pack?.size ?? "",
      feeds: item?.pack ? String(item.pack.feeds) : "",
    },
  };
}
type Draft = ReturnType<typeof toDraft>;

/** What the server wants, or null when a price isn't one. */
function toInput(d: Draft): DishInput | null {
  const price = (text: string) => priceFromInput(text, BRAND.region) ?? NaN;
  const sizes = d.sized
    ? d.sizes.map((s) => ({ ...s, price: price(s.price) }))
    : null;
  const one = sizes ? Math.min(...sizes.map((s) => s.price)) : price(d.price);
  if (Number.isNaN(one)) return null;
  return {
    name: d.name,
    description: d.description,
    category: d.category,
    price: one,
    sizes,
    veg: d.veg === "veg",
    spice: d.spice,
    serves: d.serves,
    tag: d.tag || null,
    image: d.image || null,
    art: d.art,
    choices: d.choices,
    pack: d.packed ? { ...d.pack, feeds: Number(d.pack.feeds) } : null,
  };
}

const digits = (text: string) => text.replace(/[^\d.]/g, "");

/** Everything about one dish. */
export function DishForm({
  menu,
  item,
  copy = false,
  atPhoto = false,
  onChange,
  onCopy,
  onClose,
}: {
  menu: EditorMenu;
  /** Left out: a new dish. */
  item?: MenuItem;
  /** Starts a new dish that is like `item`. */
  copy?: boolean;
  /** Opens at the picture instead of the top. */
  atPhoto?: boolean;
  onChange: Change;
  onCopy: (item: MenuItem) => void;
  onClose: () => void;
}) {
  const id = copy ? undefined : item?.id;
  const [start] = useState(() => {
    const d = toDraft(item, menu.categories[0]?.id ?? "");
    return copy ? { ...d, name: `${d.name} (copy)` } : d;
  });
  const [draft, setDraft] = useState(start);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (change: Partial<Draft>) =>
    setDraft((d) => ({ ...d, ...change }));
  const changed = JSON.stringify(draft) !== JSON.stringify(start);
  useUnsaved(changed);
  const picture = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    const at = picture.current;
    const body = at?.parentElement;
    if (!atPhoto || !at || !body) return;
    // Not scrollIntoView: that also moves the sheet itself, and its title and close button with it.
    body.scrollTop +=
      at.getBoundingClientRect().top - body.getBoundingClientRect().top - 16;
    at.querySelector<HTMLElement>("[data-gallery]")?.focus({
      preventScroll: true,
    });
  }, [atPhoto]);

  const leave = () =>
    (!changed || confirm("Close without saving your changes?")) && onClose();

  async function run(change: MenuChangeInput, done: string) {
    setBusy(true);
    setError("");
    const problem = await onChange(change, done);
    setBusy(false);
    if (problem) setError(problem);
    else onClose();
  }

  function save() {
    if (draft.sized && !draft.sizes.length) return setError("Add a size.");
    const dish = toInput(draft);
    if (!dish)
      return setError(
        `Check the prices${BRAND.region.priceDecimals ? "" : ": whole numbers only"}.`,
      );
    return run(
      {
        action: "dish",
        id,
        // An unchanged photo isn't sent: somebody else may have replaced it meanwhile.
        dish:
          id && draft.image === start.image
            ? { ...dish, image: undefined }
            : dish,
        photo: draft.photo ? draft.photo.split(",")[1] : undefined,
      },
      `Saved “${draft.name.trim()}”. Customers see it now.`,
    );
  }

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // So that picking the same file again counts as a change.
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      set({ photo: await shrinkPhoto(file) });
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  const fileButton =
    "btn-outline cursor-pointer focus-within:ring-2 focus-within:ring-primary";
  const image = draft.photo || draft.image;
  const addSize = () =>
    set({ sized: true, sizes: [...draft.sizes, { name: "", price: "" }] });

  return (
    <Sheet
      open
      onClose={leave}
      label={id ? `Edit ${item!.name}` : "New dish"}
      title={id ? "Edit dish" : "New dish"}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <SheetBody className="space-y-5 py-5">
          <Field label="Name">
            <input
              className="field mt-1"
              value={draft.name}
              onChange={(e) => set({ name: e.target.value })}
              minLength={2}
              maxLength={60}
              required
            />
          </Field>
          <Field label="Description">
            <textarea
              className="field mt-1 py-2.5"
              rows={2}
              value={draft.description}
              onChange={(e) => set({ description: e.target.value })}
              maxLength={200}
            />
          </Field>
          <Field label="Category">
            <select
              className="field mt-1"
              value={draft.category}
              onChange={(e) => set({ category: e.target.value })}
            >
              {menu.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Price</legend>
            {!draft.packed && (
              <Check
                checked={draft.sized}
                onChange={(e) =>
                  e.target.checked && !draft.sizes.length
                    ? addSize()
                    : set({ sized: e.target.checked })
                }
              >
                Comes in several sizes
              </Check>
            )}
            {draft.sized ? (
              <>
                {draft.sizes.map((s, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <Field label="Size" className="min-w-0 flex-1">
                      <input
                        className="field mt-1"
                        value={s.name}
                        placeholder="Large"
                        onChange={(e) =>
                          set({
                            sizes: replaceAt(draft.sizes, i, {
                              name: e.target.value,
                            }),
                          })
                        }
                        maxLength={30}
                        required
                      />
                    </Field>
                    <Field
                      label={`Price (${CURRENCY_SYMBOL})`}
                      className="w-24"
                    >
                      <input
                        className="field mt-1"
                        value={s.price}
                        onChange={(e) =>
                          set({
                            sizes: replaceAt(draft.sizes, i, {
                              price: digits(e.target.value),
                            }),
                          })
                        }
                        inputMode="decimal"
                        required
                      />
                    </Field>
                    <RemoveButton
                      name={s.name || "this size"}
                      onClick={() =>
                        set({ sizes: draft.sizes.filter((_, j) => j !== i) })
                      }
                    />
                  </div>
                ))}
                <button type="button" className="btn-ghost" onClick={addSize}>
                  <FaPlus size={12} aria-hidden /> Add a size
                </button>
              </>
            ) : (
              <Field label={`Price (${CURRENCY_SYMBOL})`}>
                <input
                  className="field mt-1"
                  value={draft.price}
                  onChange={(e) => set({ price: digits(e.target.value) })}
                  inputMode="decimal"
                  required
                />
              </Field>
            )}
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium">Choices</legend>
            {menu.lists.map((l) => (
              <Check
                key={l.id}
                checked={draft.choices.includes(l.id)}
                onChange={(e) =>
                  set({
                    choices: e.target.checked
                      ? [...draft.choices, l.id]
                      : draft.choices.filter((c) => c !== l.id),
                  })
                }
              >
                {l.name}{" "}
                <span className="text-sm text-muted">
                  {l.options.map((o) => o.name).join(", ")}
                </span>
              </Check>
            ))}
            {!menu.lists.length && (
              <p className="mt-1 text-sm text-muted">
                For extras or a spice level, first make a list under Choices.
              </p>
            )}
          </fieldset>

          <fieldset ref={picture} className="space-y-3">
            <legend className="text-sm font-medium">Picture</legend>
            {/* Square, as on the menu: staff see what gets cut off. */}
            <div className="relative size-40 overflow-hidden rounded-xl">
              <DishImage
                item={{
                  name: draft.name || "New dish",
                  image: image || undefined,
                  art: draft.art,
                }}
                sizes="160px"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {/* Opens the camera. Only phones and tablets have one that works this way. */}
              <label
                className={`${fileButton} hidden pointer-coarse:inline-flex`}
              >
                <FaCamera aria-hidden /> Take a photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={pick}
                />
              </label>
              <label className={fileButton}>
                <FaImage aria-hidden /> Choose a photo
                <input
                  type="file"
                  accept="image/*"
                  data-gallery
                  className="sr-only"
                  onChange={pick}
                />
              </label>
              {image && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => set({ photo: "", image: "" })}
                >
                  Remove the photo
                </button>
              )}
            </div>
            {!image && (
              <Field label="Drawing" hint="Shown while there is no photo.">
                <select
                  className="field mt-1 capitalize"
                  value={draft.art}
                  onChange={(e) => set({ art: e.target.value as DishArt })}
                >
                  {DISH_ART.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </Field>
            )}
          </fieldset>

          <Field label="Veg or non-veg">
            <select
              className="field mt-1"
              value={draft.veg}
              onChange={(e) => set({ veg: e.target.value })}
              required
            >
              {!draft.veg && <option value="">Choose…</option>}
              <option value="veg">Veg</option>
              <option value="non-veg">Non-veg</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Spice">
              <select
                className="field mt-1"
                value={draft.spice}
                onChange={(e) =>
                  set({ spice: Number(e.target.value) as Draft["spice"] })
                }
              >
                {SPICE.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Label">
              <select
                className="field mt-1"
                value={draft.tag}
                onChange={(e) => set({ tag: e.target.value as DishTag | "" })}
              >
                <option value="">None</option>
                {DISH_TAGS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Serves">
            <input
              className="field mt-1"
              value={draft.serves}
              placeholder="Serves 2"
              onChange={(e) => set({ serves: e.target.value })}
              maxLength={30}
            />
          </Field>

          {BRAND.bulk && !draft.sized && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Large orders</legend>
              <Check
                checked={draft.packed}
                onChange={(e) => set({ packed: e.target.checked })}
              >
                This is a pack for a group
              </Check>
              {draft.packed && (
                <>
                  <Field
                    label="Dish"
                    hint="Packs with the same dish are shown together."
                  >
                    <input
                      className="field mt-1"
                      value={draft.pack.dish}
                      onChange={(e) =>
                        set({ pack: { ...draft.pack, dish: e.target.value } })
                      }
                      minLength={2}
                      required
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Pack size">
                      <input
                        className="field mt-1"
                        value={draft.pack.size}
                        placeholder="Family"
                        onChange={(e) =>
                          set({ pack: { ...draft.pack, size: e.target.value } })
                        }
                        required
                      />
                    </Field>
                    <Field label="Feeds">
                      <input
                        className="field mt-1"
                        type="number"
                        min={1}
                        max={1000}
                        value={draft.pack.feeds}
                        onChange={(e) =>
                          set({
                            pack: { ...draft.pack, feeds: e.target.value },
                          })
                        }
                        required
                      />
                    </Field>
                  </div>
                </>
              )}
            </fieldset>
          )}

          {id && item && (
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              <button
                type="button"
                className="btn-ghost"
                disabled={busy}
                onClick={() =>
                  (!changed ||
                    confirm("Copy the saved dish, without your changes?")) &&
                  onCopy(item)
                }
              >
                Make a copy
              </button>
              {menu.edited.includes(id) && (
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy}
                  onClick={() =>
                    confirm(
                      `Restore “${item.name}” to the way it was first set up? All changes to it are lost, the photo too.`,
                    ) &&
                    void run(
                      { action: "reset", id },
                      `Restored “${item.name}”.`,
                    )
                  }
                >
                  Restore original
                </button>
              )}
              <button
                type="button"
                className="btn-ghost text-primary"
                disabled={busy}
                onClick={() =>
                  confirm(
                    `Take “${item.name}” off the menu? You can bring it back later.`,
                  ) &&
                  void run(
                    { action: "remove", id },
                    `Took “${item.name}” off the menu. It is under Removed dishes.`,
                  )
                }
              >
                Take off the menu
              </button>
            </div>
          )}
        </SheetBody>
        <SheetFooter className="space-y-3">
          <Problem>{error}</Problem>
          <button className="btn-primary w-full !min-h-12" disabled={busy}>
            {busy ? "One moment…" : id ? "Save changes" : "Add to the menu"}
          </button>
        </SheetFooter>
      </form>
    </Sheet>
  );
}
