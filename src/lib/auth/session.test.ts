import { describe, expect, it } from "vitest";
import {
  passcodeMatches,
  roleAtLeast,
  signSession,
  verifySession,
} from "./session";

const secret = "test-secret-at-least-16-chars";
const future = () => Math.floor(Date.now() / 1000) + 600;

describe("sessions", () => {
  it("round-trips a signed session", async () => {
    const token = await signSession({ role: "owner", exp: future() }, secret);
    expect(await verifySession(token, secret)).toMatchObject({ role: "owner" });
  });
  it("rejects tampered payloads and wrong secrets", async () => {
    const token = (await signSession(
      { role: "owner", exp: future() },
      secret,
    ))!;
    const [, sig] = token.split(".");
    const forged = `${btoa(JSON.stringify({ role: "admin", exp: future() })).replace(/=+$/, "")}.${sig}`;
    expect(await verifySession(forged, secret)).toBeNull();
    expect(
      await verifySession(token, "another-secret-another-secret"),
    ).toBeNull();
    expect(await verifySession("garbage", secret)).toBeNull();
    expect(await verifySession(undefined, secret)).toBeNull();
  });
  it("rejects expired sessions", async () => {
    const token = await signSession(
      { role: "admin", exp: Math.floor(Date.now() / 1000) - 1 },
      secret,
    );
    expect(await verifySession(token, secret)).toBeNull();
  });
  it("refuses to sign without a secret (production fail-closed)", async () => {
    expect(await signSession({ role: "owner", exp: future() }, "")).toBeNull();
  });
});

describe("roles & passcodes", () => {
  it("orders roles customer < owner < admin", () => {
    expect(roleAtLeast("admin", "owner")).toBe(true);
    expect(roleAtLeast("owner", "admin")).toBe(false);
    expect(roleAtLeast("customer", "owner")).toBe(false);
  });
  it("compares passcodes exactly", async () => {
    expect(await passcodeMatches("hunter22", "hunter22")).toBe(true);
    expect(await passcodeMatches("hunter2", "hunter22")).toBe(false);
  });
});
