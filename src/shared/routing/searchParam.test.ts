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
});
