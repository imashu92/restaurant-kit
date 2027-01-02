"use client";

import { useEffect, useState } from "react";
import { FaPlus } from "react-icons/fa6";
import type { EditorMenu } from "../lib/menu-edit";
import { move } from "../lib/move";
import type { Change } from "./dish-form";
import {
  dishes,
  Field,
  MoveButtons,
  Problem,
  RemoveButton,
  replaceAt,
  useUnsaved,
} from "./form-parts";

/** The parts of the menu, in the order customers see them. */
export function CategoryEditor({
  menu,
  onChange,
  onDraft,
}: {
  menu: EditorMenu;
  onChange: Change;
  /** Told whether there are changes that aren't saved. */
  onDraft: (changed: boolean) => void;
}) {
  const [draft, setDraft] = useState<
    { id?: string; name: string; blurb: string }[]
  >(menu.categories);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(menu.categories);
  useUnsaved(changed);
  useEffect(() => {
    onDraft(changed);
    return () => onDraft(false);
  }, [changed, onDraft]);

  async function save() {
    setBusy(true);
    setError("");
    const problem = await onChange(
      { action: "categories", categories: draft },
      "Saved the categories. Customers see them now.",
    );
    setBusy(false);
    if (problem) setError(problem);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <p className="mb-3 text-sm text-muted">
        Customers see a category once it has a dish.
      </p>
      <ul className="card divide-y divide-line">
        {draft.map((c, i) => {
          const count = menu.items.filter((d) => d.category === c.id).length;
          const name = c.name || "this category";
          return (
            <li key={c.id ?? `new-${i}`} className="space-y-3 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-muted">{dishes(count)}</span>
                <span className="flex">
                  <MoveButtons
                    name={name}
                    first={i === 0}
                    last={i === draft.length - 1}
                    onMove={(by) => setDraft(move(draft, i, i + by))}
                  />
                  {count === 0 && (
                    <RemoveButton
                      name={name}
                      onClick={() => setDraft(draft.filter((_, j) => j !== i))}
                    />
                  )}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name">
                  <input
                    className="field mt-1"
                    value={c.name}
                    onChange={(e) =>
                      setDraft(replaceAt(draft, i, { name: e.target.value }))
                    }
                    maxLength={40}
                    required
                  />
                </Field>
                <Field label="Line under the name">
                  <input
                    className="field mt-1"
                    value={c.blurb}
                    onChange={(e) =>
                      setDraft(replaceAt(draft, i, { blurb: e.target.value }))
                    }
                    maxLength={100}
                  />
                </Field>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 space-y-3">
        <Problem>{error}</Problem>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-outline"
            onClick={() => setDraft([...draft, { name: "", blurb: "" }])}
          >
            <FaPlus size={12} aria-hidden /> Add a category
          </button>
          <button className="btn-primary" disabled={busy || !changed}>
            {busy ? "Saving…" : "Save categories"}
          </button>
        </div>
      </div>
    </form>
  );
}
