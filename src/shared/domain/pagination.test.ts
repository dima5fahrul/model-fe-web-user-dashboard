import { describe, expect, it } from "vitest";
import { paginate, PAGE_SIZES } from "./pagination";

describe("pagination", () => {
  it("clamps page", () => {
    const items = Array.from({ length: 45 }, (_, i) => i + 1);
    const r = paginate(items, 5, 20);
    expect(r).toMatchObject({ page: 3, pageCount: 3, total: 45 });
    expect(r.pageItems).toEqual([41, 42, 43, 44, 45]);
    expect(paginate([], 1, 20)).toMatchObject({ page: 1, pageCount: 1, total: 0, pageItems: [] });
    expect(PAGE_SIZES).toEqual([10, 20, 50, 100]);
  });
});
