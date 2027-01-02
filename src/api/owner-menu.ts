import { NextResponse } from "next/server";
import { requireRoleApi } from "../lib/auth/server";
import { loadMenu } from "../lib/menu";
import {
  changeMenu,
  MenuChangeSchema,
  MenuEditError,
  toEditorMenu,
} from "../lib/menu-edit";
import { getStore } from "../lib/store";

/** One change to the menu (see `MenuChangeSchema`). Answers with the menu as it is now. */
export async function PATCH(req: Request) {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;
  const refuse = (error: string, status: number) =>
    NextResponse.json({ error }, { status });
  const parsed = MenuChangeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    // An unknown action means this page is older than the site: staff leave it open for days.
    return refuse(
      issue?.path[0] === "action"
        ? "This page is out of date. Reload it and try again."
        : (issue?.message ?? "Invalid request"),
      400,
    );
  }
  const store = getStore();
  try {
    await changeMenu(store, parsed.data);
    return NextResponse.json({ menu: toEditorMenu(await loadMenu(store)) });
  } catch (e) {
    if (e instanceof MenuEditError) return refuse(e.message, 409);
    console.error("[menu] change failed", e);
    return refuse("Could not save. Please try again.", 500);
  }
}
