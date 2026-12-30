import { NextResponse } from "next/server";
import { adminAuth, isFirebaseAdminConfigured } from "../lib/firebase/admin";
import { requireRoleApi } from "../lib/auth/server";

/**
 * Staff browsers sign in to Firebase with this custom token so security rules can tell them apart
 * from customers (role claim). Only issued to someone who already passed our passcode login.
 */
export async function GET() {
  const auth = await requireRoleApi("owner");
  if (auth instanceof NextResponse) return auth;
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase is not configured" },
      { status: 503 },
    );
  }
  try {
    const token = await (
      await adminAuth()
    ).createCustomToken(`staff-${auth.role}`, {
      role: auth.role,
    });
    return NextResponse.json({ token });
  } catch (e) {
    console.error(
      "[firebase] custom token failed",
      e instanceof Error ? e.message : e,
    );
    return NextResponse.json(
      { error: "Could not create a Firebase token" },
      { status: 500 },
    );
  }
}
