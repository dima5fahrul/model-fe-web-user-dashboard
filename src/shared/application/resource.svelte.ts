// Runes counterpart of the prototype's useMe(): data for the active path, a skeleton only
// while that path has no data yet, and reload()/mutate() for after a change.
import { createQuery } from "@tanstack/svelte-query";
import { ApiError, apiGet } from "../data/apiClient";
import { locale } from "../i18n/locale.svelte";
import { currentMutationEpoch, invalidateIfMutatedSince, queryClient, queryOptionsFor } from "./queryClient";

export interface ApiResource<T> {
  readonly data: T | null;
  readonly error: string | null;
  // The failure itself (null when none), for pages that word errors their own way.
  readonly failure: unknown;
  readonly loading: boolean;
  reload(): Promise<void>;
  mutate(next: T | null): void;
}

function keyFor(path: string | null): readonly ["api", string | null] {
  return ["api", path];
}

export function createApiResource<T>(path: () => string | null): ApiResource<T> {
  const query = createQuery<T | null>(() => {
    const p = path();
    return {
      queryKey: keyFor(p),
      // No abort signal: unmounting only detaches the caller, the shared request still completes
      // and is cached (the prototype never aborts it either).
      queryFn: async () => {
        const epoch = currentMutationEpoch();
        const data = await apiGet<T>(p as string);
        invalidateIfMutatedSince(epoch, keyFor(p));
        return data;
      },
      enabled: p !== null,
      ...queryOptionsFor(p ?? ""),
    };
  }, () => queryClient);

  return {
    get data() { return query.data ?? null; },
    get error() {
      const err = query.error;
      if (!err) return null;
      return err instanceof ApiError ? locale.feedback(err.code) : locale.t("common.error.generic");
    },
    get failure() { return query.error ?? null; },
    get loading() { return path() === null || (query.data === undefined && query.error === null); },
    async reload() {
      if (path() === null) return;
      await query.refetch();
    },
    mutate(next) {
      const p = path();
      if (p !== null) queryClient.setQueryData(keyFor(p), next);
    },
  };
}
