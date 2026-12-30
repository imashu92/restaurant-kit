import { NextResponse } from "next/server";
import { z } from "zod";
import { MENU_BY_ID } from "@brand/menu";
import { requireRoleApi } from "../lib/auth/server";
import { MenuOverrideSchema } from "../lib/menu";
import { getStore } from "../lib/store";

const Body = z.object({
  itemId: z.string().max(64),
  soldOut: z.boolean().optional(),
  /** Save name/description/price edits. Only the fields sent are overridden. */
  edit: MenuOverrideSchema.optional(),
  /** Restore this dish to the defaults in code. */
  reset: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !MENU_BY_ID.has(parsed.data.itemId)) {
    const msg = parsed.success
      ? "Unknown dish"
      : parsed.error.issues[0]?.message;
    return NextResponse.json(
      { error: msg ?? "Invalid request" },
      { status: 400 },
    );
  }
  const { itemId, soldOut, edit, reset } = parsed.data;
  const store = getStore();

  if (soldOut !== undefined) await store.setSoldOut(itemId, soldOut);
  if (reset) await store.setMenuOverride(itemId, null);
  else if (edit) {
    // Drop values identical to the default so "edited" only shows real changes.
    const base = MENU_BY_ID.get(itemId)!;
    const clean = Object.fromEntries(
      Object.entries(edit).filter(
        ([k, v]) => v !== undefined && v !== base[k as keyof typeof base],
      ),
    );
    await store.setMenuOverride(
      itemId,
      Object.keys(clean).length ? clean : null,
    );
  }
  return NextResponse.json({ ok: true });
}
