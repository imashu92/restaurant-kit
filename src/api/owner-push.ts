import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "../lib/auth/server";
import { getStore } from "../lib/store";

const Body = z.object({ token: z.string().min(20).max(4096) });

/** Register this staff device for new-order push notifications. */
export async function POST(req: Request) {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  if (!store.push) {
    return NextResponse.json(
      { error: "Push notifications are not available on this storage backend" },
      { status: 501 },
    );
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  await store.push.addStaffToken(parsed.data.token);
  return NextResponse.json({ ok: true });
}
