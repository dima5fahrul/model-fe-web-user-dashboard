import { cleanup, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { queryClient } from "../../../shared/application/queryClient";
import RangeProbe from "./test/RangeProbe.svelte";
import type { UsageRange } from "./usageRange.svelte";

const usage = (data_range: { first: string; last: string } | null) => ({ available: true, data_range });
let release: (() => void) | null = null;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T09:00:00Z"));
  // The boot request hangs until release(), so a click can land before the data range is known.
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => {
    release = () => resolve(new Response(JSON.stringify({ data: usage({ first: "2026-11-20", last: "2026-12-08" }), error: null }), { status: 200, headers: { "Content-Type": "application/json" } }));
  })));
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("the all preset picked before the boot data follows the data range once it lands", async () => {
  let r!: UsageRange;
  render(RangeProbe, { onRange: (x) => (r = x) });
  expect(screen.getByTestId("range").textContent).toBe("30 none");
  r.setPreset("all");
  await tick();
  expect(screen.getByTestId("range").textContent).toBe("all 2026-09-12..2026-12-10");
  release?.();
  await vi.waitFor(() => expect(screen.getByTestId("range").textContent).toBe("all 2026-11-20..2026-12-08"));
  expect(r.dataRange).toEqual({ first: "2026-11-20", last: "2026-12-08" });
});

test("without a pick the range is the capped data span", async () => {
  render(RangeProbe, { onRange: () => {} });
  release?.();
  await vi.waitFor(() => expect(screen.getByTestId("range").textContent).toBe("all 2026-11-20..2026-12-08"));
});
