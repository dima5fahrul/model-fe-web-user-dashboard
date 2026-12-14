import { describe, expect, it } from "vitest";
import type { MeKey } from "../../../shared/domain/me";
import { creditWarning, emptyLimits, keyState, limitsDraftFor, limitsPayload, limitsProblem, parseIps } from "./limits";

const key = (over: Partial<MeKey> = {}): MeKey => ({
  id: "k1", name: "Key", key_prefix: "mdx_1", status: "active", created_at: "2026-11-01T00:00:00Z", last_used_at: null,
  routing_mode: "standard", smart_class_id: null, smart_class_name: null, smart_custom: false, ...over,
});

describe("parseIps", () => {
  it("splits on commas and new lines and drops blanks", () => {
    expect(parseIps("1.1.1.1, 10.0.0.0/8,,\n")).toEqual(["1.1.1.1", "10.0.0.0/8"]);
  });
});

describe("limitsPayload", () => {
  it("clears every limit and leaves the expiry out when limits are off and the expiry is kept", () => {
    expect(limitsPayload({ ...emptyLimits, limitsOn: false, expiry: "keep" })).toEqual({
      quota_usd: null, rpm_limit: null, credit_threshold_pct: null, tpm_limit: null, allowed_models: [], ip_allowlist: [],
    });
  });

  it("sends the expiry when one is picked", () => {
    expect(limitsPayload(emptyLimits)).toMatchObject({ expires_in: "never" });
  });

  it("round-trips a key with every limit set through limitsDraftFor", () => {
    const limits = { quota_usd: 12.5, rpm_limit: 60, credit_threshold_pct: 75, tpm_limit: 100000, allowed_models: ["gpt-4o", "claude"], ip_allowlist: ["1.1.1.1", "10.0.0.0/8"] };
    expect(limitsPayload(limitsDraftFor(key(limits)))).toEqual(limits);
  });

  it("sends no threshold without a credit limit", () => {
    expect(limitsPayload({ ...emptyLimits, limitsOn: true, thrOn: true }).credit_threshold_pct).toBeNull();
  });
});

describe("keyState", () => {
  const now = Date.parse("2026-12-10T09:00:00Z");
  it("is revoked when the status is not active", () => expect(keyState(key({ status: "revoked" }), now)).toBe("revoked"));
  it("is expired once expires_at has passed", () => expect(keyState(key({ expires_at: "2026-12-10T08:59:59Z" }), now)).toBe("expired"));
  it("is quota once spending reaches the quota", () => expect(keyState(key({ quota_usd: 5, quota_spent_usd: 5 }), now)).toBe("quota"));
  it("is active otherwise", () => expect(keyState(key({ expires_at: "2027-01-01T00:00:00Z", quota_usd: 5, quota_spent_usd: 1 }), now)).toBe("active"));
});

describe("creditWarning", () => {
  it("is true once spending reaches the threshold share", () => expect(creditWarning(key({ quota_usd: 10, quota_spent_usd: 8, credit_threshold_pct: 80 }))).toBe(true));
  it("is false below it or without a threshold", () => {
    expect(creditWarning(key({ quota_usd: 10, quota_spent_usd: 7.9, credit_threshold_pct: 80 }))).toBe(false);
    expect(creditWarning(key({ quota_usd: 10, quota_spent_usd: 10 }))).toBe(false);
  });
});

describe("limitsProblem", () => {
  const on = { ...emptyLimits, limitsOn: true };
  it("accepts limits that are off or valid", () => {
    expect(limitsProblem({ ...emptyLimits, quotaOn: true, quota: "" })).toBeNull();
    expect(limitsProblem({ ...on, quotaOn: true, quota: "10", rpmOn: true, rpm: "60" })).toBeNull();
  });
  it("names the first bad field", () => {
    expect(limitsProblem({ ...on, quotaOn: true, quota: "0" })?.message).toBe("Enter a credit limit above 0, or turn it off.");
    expect(limitsProblem({ ...on, rpmOn: true, rpm: "1.5" })?.message).toBe("Enter an RPM limit from 1 to 100,000, or turn it off.");
    expect(limitsProblem({ ...on, tpmOn: true, tpm: "0" })?.message).toBe("Enter a TPM limit from 1 to 100,000,000, or turn it off.");
    expect(limitsProblem({ ...on, quotaOn: true, quota: "5", thrOn: true, thr: "101" })?.message).toBe("Enter a credit threshold from 1 to 100, or turn it off.");
    expect(limitsProblem({ ...on, modelsOn: true })?.message).toBe("Choose at least one model, or turn Supported models off.");
    expect(limitsProblem({ ...on, ips: Array.from({ length: 21 }, (_, i) => `10.0.0.${i}`).join("\n") })).toEqual({ message: "You can add up to {count} IP addresses.", values: { count: 20 } });
  });
});
