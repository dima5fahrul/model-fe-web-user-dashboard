import { describe, expect, it } from "vitest";
import { tabFrom } from "./company.svelte";

describe("tabFrom", () => {
  it("opens the named tab, the structure otherwise", () => {
    expect(tabFrom("keys")).toBe("keys");
    expect(tabFrom("overview")).toBe("overview");
    expect(tabFrom(null)).toBe("structure");
    expect(tabFrom("billing")).toBe("structure");
    expect(tabFrom("7")).toBe("structure");
  });
});
