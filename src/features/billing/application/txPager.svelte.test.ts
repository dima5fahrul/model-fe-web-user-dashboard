import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { createTxPager } from "./txPager.svelte";

describe("createTxPager", () => {
  it("starts on page 1 and moves between pages", () => {
    const cleanup = $effect.root(() => {
      const pager = createTxPager(() => "a");
      expect(pager.page).toBe(1);
      pager.setPage(3);
      expect(pager.page).toBe(3);
      pager.reset();
      expect(pager.page).toBe(1);
    });
    cleanup();
  });

  it("goes back to page 1 when the source changes, and does not remember the old page", () => {
    const cleanup = $effect.root(() => {
      let key = $state("personal");
      const pager = createTxPager(() => key);
      pager.setPage(2);
      key = "org_a";
      flushSync();
      expect(pager.page).toBe(1);
      key = "personal";
      flushSync();
      expect(pager.page).toBe(1);
      pager.setPage(4);
      expect(pager.page).toBe(4);
    });
    cleanup();
  });

  it("reset after a page pick lands on page 1 even when already reset once", () => {
    const cleanup = $effect.root(() => {
      const pager = createTxPager(() => "a");
      pager.reset();
      pager.setPage(2);
      pager.reset();
      expect(pager.page).toBe(1);
    });
    cleanup();
  });
});
