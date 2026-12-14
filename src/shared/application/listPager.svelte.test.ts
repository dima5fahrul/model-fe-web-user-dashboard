import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { createListPager } from "./listPager.svelte";

const items = Array.from({ length: 30 }, (_, i) => i);

describe("createListPager", () => {
  it("pages the list with the initial size", () => {
    const cleanup = $effect.root(() => {
      const pg = createListPager(() => items, () => "", 12);
      expect(pg.pageItems).toEqual(items.slice(0, 12));
      expect(pg.pageCount).toBe(3);
      pg.setPage(3);
      expect(pg.pageItems).toEqual(items.slice(24));
    });
    cleanup();
  });

  it("goes back to page 1 when the search changes, and not to the old page when it changes back", () => {
    const cleanup = $effect.root(() => {
      let q = $state("");
      const pg = createListPager(() => items, () => q, 12);
      pg.setPage(2);
      q = "a";
      flushSync();
      expect(pg.page).toBe(1);
      q = "";
      flushSync();
      expect(pg.page).toBe(1);
    });
    cleanup();
  });

  it("goes back to page 1 when the page size changes", () => {
    const cleanup = $effect.root(() => {
      const pg = createListPager(() => items, () => "", 12);
      pg.setPage(3);
      pg.setPageSize(10);
      expect(pg.page).toBe(1);
      expect(pg.pageSize).toBe(10);
      expect(pg.pageCount).toBe(3);
    });
    cleanup();
  });

  it("clamps the page when the list shrinks", () => {
    const cleanup = $effect.root(() => {
      let list = $state(items);
      const pg = createListPager(() => list, () => "", 12);
      pg.setPage(3);
      list = items.slice(0, 5);
      flushSync();
      expect(pg.page).toBe(1);
    });
    cleanup();
  });
});
