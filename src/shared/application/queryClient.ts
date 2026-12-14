// One query cache for the whole portal. Mirrors the prototype's lib/api.ts cache:
// a few "me" paths are reused for 15 s, everything else is refetched on every mount,
// identical concurrent GETs share one request, and every mutation marks the cache stale.
import { QueryClient } from "@tanstack/svelte-query";
import { onMutationSettled } from "../data/apiClient";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
  },
});

export const SHARED_PATHS = /^\/api\/v1\/me\/(config|profile|models|billing|summary|smart-routing)(\?|$)/;

const SHARED_TTL_MS = 15_000;

export function queryOptionsFor(path: string): { staleTime: number; gcTime: number } {
  return SHARED_PATHS.test(path) ? { staleTime: SHARED_TTL_MS, gcTime: Infinity } : { staleTime: 0, gcTime: 0 };
}

// Success or failure, the server may have changed: mark everything stale, but leave what is
// on screen alone until its next mount or reload().
export function installMutationInvalidation(): () => void {
  return onMutationSettled(() => {
    void queryClient.invalidateQueries({ refetchType: "none" });
  });
}
