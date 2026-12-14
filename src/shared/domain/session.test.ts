import { describe, expect, it } from "vitest";
import { decodeJwtPayload, isPlatformAdminToken } from "./session";

const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jwt = (p: Record<string, unknown>) => `${b64({ alg: "none" })}.${b64(p)}.sig`;

describe("session", () => {
  it("detects platform admin tokens", () => {
    expect(isPlatformAdminToken(jwt({}))).toBe(true);
    expect(isPlatformAdminToken(jwt({ customer_id: "c1" }))).toBe(false);
    expect(isPlatformAdminToken("garbage")).toBe(false);
    expect(isPlatformAdminToken(null)).toBe(false);
    expect(decodeJwtPayload(jwt({ a: 1 }))).toEqual({ a: 1 });
  });
});
