import { describe, expect, it } from "vitest";
import { fallbackRange, presetRange } from "./dateRange";

describe("dateRange", () => {
  it("falls back", () => {
    expect(fallbackRange(null, "2026-12-10")).toEqual({ preset: "30", range: { from: "2026-11-11", to: "2026-12-10" } });
    expect(fallbackRange({ first: "2026-12-01", last: "2026-12-09" }, "2026-12-10")).toEqual({ preset: "all", range: { from: "2026-12-01", to: "2026-12-09" } });
    expect(fallbackRange({ first: "2026-01-01", last: "2026-12-09" }, "2026-12-10")).toEqual({ preset: "custom", range: { from: "2026-09-11", to: "2026-12-09" } });
  });
  it("presets", () => {
    expect(presetRange("7", "2026-12-10", null)).toEqual({ from: "2026-12-04", to: "2026-12-10" });
    expect(presetRange("today", "2026-12-10", null)).toEqual({ from: "2026-12-10", to: "2026-12-10" });
    expect(presetRange("all", "2026-12-10", null)).toEqual({ from: "2026-09-12", to: "2026-12-10" });
    expect(presetRange("all", "2026-12-10", { first: "2026-01-01", last: "2026-02-01" })).toEqual({ from: "2026-01-01", to: "2026-02-01" });
  });
});
