// Reads and actions of the API keys page.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { MeConfig, MeKey, MeModel, MeProfile } from "../../../shared/domain/me";
import { locale } from "../../../shared/i18n/locale.svelte";
import { CONFIG_PATH, KEYS_PATH, MODELS_PATH, PROFILE_PATH, postKey, removeKeyById, revokeKeyById } from "../data/keysRepository";
import { limitsPayload, limitsProblem, type LimitsDraft } from "../domain/limits";

export const createKeys = (): ApiResource<MeKey[]> => createApiResource<MeKey[]>(() => KEYS_PATH);
export const createConfig = (): ApiResource<MeConfig> => createApiResource<MeConfig>(() => CONFIG_PATH);
export const createProfile = (): ApiResource<MeProfile> => createApiResource<MeProfile>(() => PROFILE_PATH);
// modelsPath: whose models a key may be limited to (a company key uses the company's list).
export const createModelList = (path: () => string | undefined = () => undefined): ApiResource<MeModel[]> =>
  createApiResource<MeModel[]>(() => path() ?? MODELS_PATH);

// The draft's first problem in the current language, or null (P:useLimitsCheck).
export function checkLimits(d: LimitsDraft): string | null {
  const bad = limitsProblem(d);
  return bad ? locale.ui(bad.message, bad.values) : null;
}

export type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };

async function attempt<T>(run: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? locale.feedback(err.code) : locale.ui("Could not save changes. Try again.") };
  }
}

// The new key's secret, to be shown once.
export function createKey(name: string, limits: LimitsDraft): Promise<Outcome<string>> {
  return attempt(async () => (await postKey({ name: name.trim() || undefined, ...limitsPayload(limits) })).key);
}

// Optimistic: the list changes at once and is restored if the server refuses; reloaded after success.
async function optimistic(keys: ApiResource<MeKey[]>, next: (list: MeKey[]) => MeKey[], run: () => Promise<unknown>): Promise<string | null> {
  const before = keys.data;
  keys.mutate(before ? next(before) : before);
  const res = await attempt(run);
  if (res.ok) { void keys.reload(); return null; }
  keys.mutate(before);
  return res.error;
}

export const revokeKey = (keys: ApiResource<MeKey[]>, id: string): Promise<string | null> =>
  optimistic(keys, (list) => list.map((k) => (k.id === id ? { ...k, status: "revoked" } : k)), () => revokeKeyById(id));

export const removeKey = (keys: ApiResource<MeKey[]>, id: string): Promise<string | null> =>
  optimistic(keys, (list) => list.filter((k) => k.id !== id), () => removeKeyById(id));
