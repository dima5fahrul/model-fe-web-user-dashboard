import { flushSync } from "svelte";
import { afterEach, expect, test, vi } from "vitest";
import { debounced } from "./debounced.svelte";
import { keepLatest } from "./keepLatest.svelte";

afterEach(() => vi.useRealTimers());

test("keepLatest keeps the last value through a null", () => {
  let src = $state<string[] | null>(null);
  const cleanup = $effect.root(() => {
    const kept = keepLatest(() => src);
    expect(kept.value).toBeNull();
    src = ["a"];
    expect(kept.value).toEqual(["a"]);
    src = null;
    expect(kept.value).toEqual(["a"]);
  });
  cleanup();
});

test("debounced follows the source after the delay only", () => {
  vi.useFakeTimers();
  let src = $state("");
  let d!: { readonly value: string };
  const cleanup = $effect.root(() => { d = debounced(() => src, 350); });
  flushSync();
  src = "ha";
  flushSync();
  vi.advanceTimersByTime(200);
  src = "halo";
  flushSync();
  vi.advanceTimersByTime(349);
  expect(d.value).toBe("");
  vi.advanceTimersByTime(1);
  expect(d.value).toBe("halo");
  cleanup();
});
