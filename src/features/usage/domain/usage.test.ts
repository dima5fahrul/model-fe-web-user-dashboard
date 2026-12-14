import { expect, test } from "vitest";
import { colorFor, filterQuery, modelSlices, stackedModel, usageTab } from "./usage";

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

const model = (i: number, requests: number) => ({ model_id: `m${i}`, display_name: `M${i}`, requests, tokens_in: 0, tokens_out: 0, cost_usd: 0 });

test("modelSlices drops zeros, ranks, and folds more than eight models into Other", () => {
  const few = modelSlices([model(1, 5), model(2, 0), model(3, 9)], (m) => m.requests, "Other");
  expect(few.map((s) => [s.id, s.value])).toEqual([["m3", 9], ["m1", 5]]);
  const many = modelSlices(Array.from({ length: 10 }, (_, i) => model(i, 100 - i)), (m) => m.requests, "Other");
  expect(many).toHaveLength(8);
  expect(many[7]).toEqual({ id: "__other", label: "Other", value: 93 + 92 + 91, color: "var(--viz-other)" });
  expect(many[0].color).toBe("var(--series-1)");
});

test("stackedModel sums tokens per day and folds the tail into Other", () => {
  const days = ["2026-12-01", "2026-12-02"];
  const row = (date: string, i: number, t: number) => ({ date, model_id: `m${i}`, display_name: `M${i}`, requests: 1, tokens_in: t, tokens_out: t, cost_usd: 0 });
  const two = stackedModel(days, [row(days[0], 1, 5), row(days[0], 2, 1), row(days[1], 1, 2)], "Other");
  expect(two.keys.map((k) => k.id)).toEqual(["m1", "m2"]);
  expect(two.perDay[0].get("m1")).toBe(10);
  expect(two.perDay[1].get("m2")).toBeUndefined();
  const nine = stackedModel(days, Array.from({ length: 9 }, (_, i) => row(days[0], i, 100 - i)), "Other");
  expect(nine.keys).toHaveLength(8);
  expect(nine.keys[7].id).toBe("__other");
  expect(nine.perDay[0].get("__other")).toBe(2 * (93 + 92));
});
