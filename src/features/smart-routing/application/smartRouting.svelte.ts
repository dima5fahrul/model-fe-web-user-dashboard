// Reads and actions of the Smart Routing page.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { DateRange } from "../../../shared/domain/dateRange";
import type { MeKey, MeSmart, MeSmartStats } from "../../../shared/domain/me";
import { locale } from "../../../shared/i18n/locale.svelte";
import { limitsPayload, type LimitsDraft, type Outcome } from "../../keys";
import { patchKeyLimits, patchKeyRouting, postSmartKey, SMART_PATH, statsPath } from "../data/smartRoutingRepository";

export const createSmart = (): ApiResource<MeSmart> => createApiResource<MeSmart>(() => SMART_PATH);
// Period stats, read only once Smart Routing is ready and a range is known.
export const createSmartStats = (range: () => DateRange | null): ApiResource<MeSmartStats> =>
  createApiResource<MeSmartStats>(() => { const r = range(); return r ? statsPath(r) : null; });

type Setup = { class_id: string } | { custom: Record<string, string> };

async function attempt<T>(run: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? locale.feedback(err.code) : locale.ui("Could not save changes. Try again.") };
  }
}

// The new key's secret, to be shown once.
export const createSmartKey = (name: string, setup: Setup, limits: LimitsDraft): Promise<Outcome<string>> =>
  attempt(async () => (await postSmartKey({ name: name.trim(), routing_mode: "smart", ...setup, ...limitsPayload(limits) })).key);

export const saveRouting = (id: string, setup: Setup): Promise<Outcome<unknown>> => attempt(() => patchKeyRouting(id, setup));
export const saveLimits = (id: string, payload: ReturnType<typeof limitsPayload>): Promise<Outcome<unknown>> => attempt(() => patchKeyLimits(id, payload));

// Optimistic edit of one key in the list; the returned function puts the old list back.
export function patchKey(keys: ApiResource<MeKey[]>, id: string, patch: Partial<MeKey>): () => void {
  const before = keys.data;
  keys.mutate(before ? before.map((x) => (x.id === id ? { ...x, ...patch } : x)) : before);
  return () => keys.mutate(before);
}
