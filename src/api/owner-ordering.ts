import { RESTAURANT_HOURS } from "@brand/config";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "../lib/auth/server";
import { overrideFor } from "../lib/opening";
import { getStore } from "../lib/store";

const minutes = z.number().int().min(5).max(180);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("pause"), minutes: minutes.nullable() }),
  z.object({ action: z.literal("extend"), minutes }),
  z.object({ action: z.literal("reset") }),
]);

/** Staff stop taking orders for a while, or keep taking them after the last order. */
export async function PATCH(req: Request) {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  await getStore().setOrderingOverride(
    overrideFor(parsed.data, RESTAURANT_HOURS),
  );
  return NextResponse.json({ ok: true });
}
