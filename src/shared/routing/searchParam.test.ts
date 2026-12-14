import { describe, expect, it } from "vitest";
import { searchParam } from "./searchParam.svelte";

describe("searchParam", () => {
  it("replaces the URL instead of pushing a history entry", () => {
    const before = history.length;
    const tab = searchParam("tab");
    expect(tab.value).toBeNull();
    tab.set("logs");
    expect(location.search).toBe("?tab=logs");
    expect(tab.value).toBe("logs");
    expect(history.length).toBe(before);
  });

  it("reads a numeric value as a string and removes it without a history entry", () => {
    const before = history.length;
    const flag = searchParam("new");
    flag.set("1");
    expect(flag.value).toBe("1");
    flag.remove();
    expect(flag.value).toBeNull();
    expect(location.search).not.toContain("new");
    expect(history.length).toBe(before);
  });
});
