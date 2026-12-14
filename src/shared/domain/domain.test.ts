import { describe, expect, it } from "vitest";
import { decodeJwtPayload, isPlatformAdminToken } from "./session";
import { fallbackRange, presetRange } from "./dateRange";
import { paginate, PAGE_SIZES } from "./pagination";
import { parseTags } from "./tags";
import { formatLimit, type MeBudget } from "./me";
import { unitPath, unitTree, type OrgUnit } from "./org";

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

describe("dateRange", () => {
  it("falls back", () => {
    expect(fallbackRange(null, "2026-12-10")).toEqual({ preset: "30", range: { from: "2026-11-11", to: "2026-12-10" } });
    expect(fallbackRange({ first: "2026-12-01", last: "2026-12-09" }, "2026-12-10")).toEqual({ preset: "all", range: { from: "2026-12-01", to: "2026-12-09" } });
    expect(fallbackRange({ first: "2026-01-01", last: "2026-12-09" }, "2026-12-10")).toEqual({ preset: "custom", range: { from: "2026-09-11", to: "2026-12-09" } });
  });
  it("presets", () => {
    expect(presetRange("7", "2026-12-10", null)).toEqual({ from: "2026-12-04", to: "2026-12-10" });
    expect(presetRange("today", "2026-12-10", null)).toEqual({ from: "2026-12-10", to: "2026-12-10" });
    expect(presetRange("all", "2026-12-10", null)).toEqual({ from: "2026-09-12", to: "2026-12-10" });
    expect(presetRange("all", "2026-12-10", { first: "2026-01-01", last: "2026-02-01" })).toEqual({ from: "2026-01-01", to: "2026-02-01" });
  });
});

describe("pagination", () => {
  it("clamps page", () => {
    const items = Array.from({ length: 45 }, (_, i) => i + 1);
    const r = paginate(items, 5, 20);
    expect(r).toMatchObject({ page: 3, pageCount: 3, total: 45 });
    expect(r.pageItems).toEqual([41, 42, 43, 44, 45]);
    expect(paginate([], 1, 20)).toMatchObject({ page: 1, pageCount: 1, total: 0, pageItems: [] });
    expect(PAGE_SIZES).toEqual([10, 20, 50, 100]);
  });
});

describe("tags", () => {
  it("parses", () => expect(parseTags("a, b,, A ")).toEqual(["a", "b"]));
});

describe("me", () => {
  const b = (limit_type: "cost" | "tokens", limit_value: number) => ({ limit_type, limit_value }) as MeBudget;
  it("formats limits", () => {
    expect(formatLimit(b("cost", 5), "en-US")).toBe("$5.00");
    expect(formatLimit(b("tokens", 2_500_000), "en-US")).toBe("2.5M");
  });
});

describe("org", () => {
  const units: OrgUnit[] = [
    { id: "d", parent_id: "v", kind: "department", name: "Dept", active_keys: 0 },
    { id: "v", parent_id: "bu", kind: "division", name: "Div", active_keys: 0 },
    { id: "bu", parent_id: null, kind: "business_unit", name: "BU", active_keys: 0 },
  ];
  it("builds tree and path", () => {
    expect(unitTree(units).map((x) => [x.unit.id, x.depth])).toEqual([["bu", 0], ["v", 1], ["d", 2]]);
    expect(unitPath(units, "d")).toBe("BU / Div / Dept");
    expect(unitPath(units, null)).toBe("");
  });
});
