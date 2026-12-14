import { describe, expect, it } from "vitest";
import { queryClient, queryOptionsFor, SHARED_PATHS } from "./queryClient";

describe("queryClient", () => {
  it("does not retry or refetch on focus/reconnect", () => {
    const q = queryClient.getDefaultOptions().queries!;
    expect(q.retry).toBe(false);
    expect(q.refetchOnWindowFocus).toBe(false);
    expect(q.refetchOnReconnect).toBe(false);
  });

  it("keeps shared me paths for 15 s and nothing else", () => {
    for (const p of ["config", "profile", "models", "billing", "summary", "smart-routing"]) {
      expect(queryOptionsFor(`/api/v1/me/${p}`)).toEqual({ staleTime: 15_000, gcTime: Infinity });
    }
    expect(SHARED_PATHS.test("/api/v1/me/summary?from=1")).toBe(true);
    expect(queryOptionsFor("/api/v1/me/keys")).toEqual({ staleTime: 0, gcTime: 0 });
    expect(queryOptionsFor("/api/v1/me/profiles")).toEqual({ staleTime: 0, gcTime: 0 });
  });
});
