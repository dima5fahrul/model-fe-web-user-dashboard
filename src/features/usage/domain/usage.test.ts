import { expect, test } from "vitest";
import { colorFor, filterQuery, usageTab } from "./usage";

test("filterQuery adds key and model only when set", () => {
  expect(filterQuery("2026-12-01", "2026-12-10", { key: "k1", model: "" })).toBe("from=2026-12-01&to=2026-12-10&key_id=k1");
  expect(filterQuery("2026-12-01", "2026-12-10", { key: "k1", model: "m1" })).toBe("from=2026-12-01&to=2026-12-10&key_id=k1&model_id=m1");
});

test("colorFor is deterministic and follows the id-sorted slot", () => {
  const ids = ["m-b", "m-a", "m-c"];
  expect(colorFor(ids, "m-b")).toBe(colorFor([...ids], "m-b"));
  expect(colorFor(ids, "m-a")).toBe("var(--series-1)");
  expect(colorFor(ids, "m-c")).toBe("var(--series-3)");
  expect(colorFor(ids, "missing")).toBe("var(--viz-other)");
});

test("usageTab reads the URL, falls back on the path", () => {
  expect(usageTab("provider", "/me/usage")).toBe("provider");
  expect(usageTab(null, "/me/logs")).toBe("logs");
  expect(usageTab("bogus", "/me/usage")).toBe("usage");
});
