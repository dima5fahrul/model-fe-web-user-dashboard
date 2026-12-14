import { flushSync } from "svelte";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { queryClient } from "../../../shared/application/queryClient";
import { FILTER_OPTIONS_PATH } from "../data/usageRepository";
import { createLogsQuery } from "./logsQuery.svelte";
import { createFilterOptions } from "./usageResources.svelte";

beforeEach(() => { vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {}))); });
afterEach(() => { queryClient.clear(); vi.unstubAllGlobals(); });

test("changing a filter or the range and changing it back leaves the logs on page 1", () => {
  let range = $state({ from: "2026-12-01", to: "2026-12-10" });
  const cleanup = $effect.root(() => {
    const lq = createLogsQuery(() => range);
    lq.setPage(3);
    flushSync();
    expect(lq.page).toBe(3);
    lq.setSelect("status", "error");
    expect(lq.page).toBe(1);
    lq.setSelect("status", "");
    expect(lq.page).toBe(1);
    lq.setPage(2);
    expect(lq.page).toBe(2);
    range = { ...range, to: "2026-12-09" };
    expect(lq.page).toBe(1);
    range = { ...range, to: "2026-12-10" };
    expect(lq.page).toBe(1);
    lq.setPage(4);
    lq.setPageSize(50);
    expect(lq.page).toBe(1);
  });
  cleanup();
});

test("filter options survive a response without filter_options", async () => {
  const opts = { models: [{ id: "m1", name: "M1" }], tiers: [], keys: [] };
  queryClient.setQueryData(["api", FILTER_OPTIONS_PATH], { available: true, total: 0, page: 1, page_size: 1, items: [], filter_options: opts });
  const cleanup = $effect.root(() => {
    const o = createFilterOptions();
    expect(o.value).toEqual({ models: opts.models, keys: [] });
    queryClient.setQueryData(["api", FILTER_OPTIONS_PATH], { available: true, total: 0, page: 1, page_size: 1, items: [] });
    flushSync();
    expect(o.value).toEqual({ models: opts.models, keys: [] });
  });
  cleanup();
});
