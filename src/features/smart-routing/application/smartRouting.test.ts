import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { MeKey } from "../../../shared/domain/me";
import { emptyLimits } from "../../keys";

const repo = vi.hoisted(() => ({ postSmartKey: vi.fn(), patchKeyLimits: vi.fn(), patchKeyRouting: vi.fn() }));
vi.mock("../data/smartRoutingRepository", async (orig) => ({ ...(await orig<object>()), ...repo }));
const { createSmartKey, patchKey, saveRouting } = await import("./smartRouting.svelte");

beforeEach(() => vi.clearAllMocks());

const key = (id: string): MeKey => ({
  id, name: id, key_prefix: id, status: "active", created_at: "", last_used_at: null,
  routing_mode: "smart", smart_class_id: null, smart_class_name: null, smart_custom: false,
});

describe("smart routing actions", () => {
  it("creates a smart key with the trimmed name, the setup and the limits", async () => {
    repo.postSmartKey.mockResolvedValue({ key: "secret" });
    expect(await createSmartKey(" Bot ", { class_id: "c1" }, emptyLimits)).toEqual({ ok: true, value: "secret" });
    expect(repo.postSmartKey.mock.calls[0]).toEqual([{
      name: "Bot", routing_mode: "smart", class_id: "c1",
      expires_in: "never", quota_usd: null, rpm_limit: null, credit_threshold_pct: null, tpm_limit: null, allowed_models: [], ip_allowlist: [],
    }]);
  });

  it("turns a refused save into a message", async () => {
    repo.patchKeyRouting.mockRejectedValue(new ApiError("SOME_CODE", "x", 409));
    const res = await saveRouting("k", { custom: { t1: "m1" } });
    expect(repo.patchKeyRouting).toHaveBeenCalledWith("k", { custom: { t1: "m1" } });
    expect(res.ok).toBe(false);
  });

  it("patches one key at once and puts the old list back on rollback", () => {
    const list = [key("a"), key("b")];
    const res = { data: list, error: null, loading: false, reload: vi.fn(), mutate(next: MeKey[] | null) { res.data = next as MeKey[]; } };
    const rollback = patchKey(res as unknown as ApiResource<MeKey[]>, "b", { quota_usd: 5 });
    expect(res.data.map((k) => k.quota_usd)).toEqual([undefined, 5]);
    rollback();
    expect(res.data).toBe(list);
  });
});
