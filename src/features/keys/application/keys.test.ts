import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { MeKey } from "../../../shared/domain/me";
import { emptyLimits } from "../domain/limits";

const repo = vi.hoisted(() => ({ postKey: vi.fn(), revokeKeyById: vi.fn(), removeKeyById: vi.fn() }));
vi.mock("../data/keysRepository", async (orig) => ({ ...(await orig<object>()), ...repo }));
const { checkLimits, createKey, removeKey, revokeKey } = await import("./keys.svelte");

const key = (id: string): MeKey => ({
  id, name: id, key_prefix: `mdx_${id}`, status: "active", created_at: "2026-11-01T00:00:00Z", last_used_at: null,
  routing_mode: "standard", smart_class_id: null, smart_class_name: null, smart_custom: false,
});

function fakeKeys(list: MeKey[]) {
  const seen: (MeKey[] | null)[] = [];
  const res: ApiResource<MeKey[]> & { seen: typeof seen } = {
    data: list, error: null,
    failure: null, loading: false, seen,
    reload: vi.fn(async () => {}),
    mutate(next) { seen.push(next); (res as { data: MeKey[] | null }).data = next; },
  };
  return res;
}

beforeEach(() => vi.clearAllMocks());

describe("keys actions", () => {
  it("creates with the trimmed name (or none) and the limits, returning the secret", async () => {
    repo.postKey.mockResolvedValue({ key: "secret" });
    expect(await createKey("  ", emptyLimits)).toEqual({ ok: true, value: "secret" });
    expect(repo.postKey.mock.calls[0]).toEqual([{
      name: undefined, expires_in: "never", quota_usd: null, rpm_limit: null, credit_threshold_pct: null, tpm_limit: null, allowed_models: [], ip_allowlist: [],
    }]);
  });

  it("sends every limit that is switched on", async () => {
    repo.postKey.mockResolvedValue({ key: "secret" });
    await createKey(" CI ", {
      ...emptyLimits, expiry: "30d", limitsOn: true, quotaOn: true, quota: "50", thrOn: true, thr: "80",
      rpmOn: true, rpm: "1200", tpmOn: false, tpm: "9", modelsOn: true, models: ["m1"], ips: "10.0.0.1, 10.0.0.2",
    });
    expect(repo.postKey.mock.calls[0]).toEqual([{
      name: "CI", expires_in: "30d", quota_usd: 50, rpm_limit: 1200, credit_threshold_pct: 80, tpm_limit: null,
      allowed_models: ["m1"], ip_allowlist: ["10.0.0.1", "10.0.0.2"],
    }]);
  });

  it("shows a revoke at once and reloads after success", async () => {
    repo.revokeKeyById.mockResolvedValue(null);
    const keys = fakeKeys([key("a"), key("b")]);
    expect(await revokeKey(keys, "b")).toBeNull();
    expect(keys.seen[0]?.map((k) => k.status)).toEqual(["active", "revoked"]);
    expect(keys.reload).toHaveBeenCalled();
  });

  it("restores the list and returns the error when a delete is refused", async () => {
    repo.removeKeyById.mockRejectedValue(new ApiError("SOME_CODE", "x", 409));
    const list = [key("a"), key("b")];
    const keys = fakeKeys(list);
    const err = await removeKey(keys, "a");
    expect(typeof err).toBe("string");
    expect(keys.seen[0]?.map((k) => k.id)).toEqual(["b"]);
    expect(keys.data).toBe(list);
    expect(keys.reload).not.toHaveBeenCalled();
  });

  it("translates the first limits problem", () => {
    expect(checkLimits({ ...emptyLimits, limitsOn: true, quotaOn: true, quota: "0" })).toBeTruthy();
    expect(checkLimits(emptyLimits)).toBeNull();
  });
});
