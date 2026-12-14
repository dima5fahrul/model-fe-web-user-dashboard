import { afterEach, describe, expect, it, vi } from "vitest";
import { theme } from "./theme.svelte";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  theme.set("light");
});

describe("theme", () => {
  it("applies and persists the theme", () => {
    theme.set("dark");
    expect(theme.value).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("ai_gateway_theme")).toBe("dark");
  });

  it("still applies the attribute when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    theme.set("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("applyStoredTheme applies the stored value", () => {
    document.documentElement.removeAttribute("data-theme");
    theme.applyStoredTheme();
    expect(document.documentElement.dataset.theme).toBe(theme.value);
  });
});
