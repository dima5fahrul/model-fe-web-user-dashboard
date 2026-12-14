import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyLimits } from "../../keys";
import { addUnit, createOrgKey, removeUnit, renameUnit, saveOrgKeyLimits } from "./company.svelte";

// The requests of the company page, with their full bodies (P:HierarchyTab, P:OrgKeys).
const BASE = "/api/v1/org/org_acme";
let fetchMock: ReturnType<typeof vi.fn>;
const sent = () => (fetchMock.mock.calls as [string, RequestInit][]).map(([path, init]) => ({
  path, method: init?.method ?? "GET", body: init?.body === undefined ? undefined : JSON.parse(init.body as string),
}));

beforeEach(() => {
  fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: { key: "sk-org-secret" }, error: null }), { status: 200, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const unit = { id: "u_eng", name: "Engineering", parent_id: null } as unknown as Parameters<typeof renameUnit>[1];
const limits = {
  ...emptyLimits, expiry: "30d" as typeof emptyLimits.expiry, limitsOn: true, quotaOn: true, quota: "25", thrOn: true, thr: "75",
  rpmOn: true, rpm: "60", tpmOn: false, tpm: "", modelsOn: true, models: ["gpt-4o"], ips: "10.0.0.1\n10.0.0.0/24",
};
const limitsBody = { expires_in: "30d", quota_usd: 25, rpm_limit: 60, credit_threshold_pct: 75, tpm_limit: null, allowed_models: ["gpt-4o"], ip_allowlist: ["10.0.0.1", "10.0.0.0/24"] };

describe("unit requests", () => {
  it("adds a unit under its parent with the trimmed name", async () => {
    await addUnit(BASE, "  Platform  ", unit);
    expect(sent()).toEqual([{ path: `${BASE}/units`, method: "POST", body: { name: "Platform", parent_id: "u_eng" } }]);
  });
  it("adds a top-level unit without a parent", async () => {
    await addUnit(BASE, "Sales", null);
    expect(sent()).toEqual([{ path: `${BASE}/units`, method: "POST", body: { name: "Sales" } }]);
  });
  it("renames a unit", async () => {
    await renameUnit(BASE, unit, " Eng ");
    expect(sent()).toEqual([{ path: `${BASE}/units/u_eng`, method: "PATCH", body: { name: "Eng" } }]);
  });
  it("deletes a unit", async () => {
    await removeUnit(BASE, "u_eng");
    expect(sent()).toEqual([{ path: `${BASE}/units/u_eng`, method: "DELETE", body: undefined }]);
  });
});

describe("company key requests", () => {
  it("creates a key with its unit and limits, and returns the secret", async () => {
    expect(await createOrgKey(BASE, " CI bot ", "u_eng", limits)).toEqual({ ok: true, value: "sk-org-secret" });
    expect(sent()).toEqual([{ path: `${BASE}/keys`, method: "POST", body: { name: "CI bot", unit_id: "u_eng", ...limitsBody } }]);
  });
  it("creates an unnamed key without limits", async () => {
    await createOrgKey(BASE, "  ", undefined, emptyLimits);
    expect(sent()).toEqual([{
      path: `${BASE}/keys`, method: "POST",
      body: { expires_in: "never", quota_usd: null, rpm_limit: null, credit_threshold_pct: null, tpm_limit: null, allowed_models: [], ip_allowlist: [] },
    }]);
  });
  it("saves a key's limits", async () => {
    await saveOrgKeyLimits(BASE, "k_1", { ...limits, expiry: "keep" });
    const { expires_in: _drop, ...rest } = limitsBody;
    expect(sent()).toEqual([{ path: `${BASE}/keys/k_1/limits`, method: "PATCH", body: rest }]);
  });
});
