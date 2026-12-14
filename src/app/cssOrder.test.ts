// Guards the order of cross-feature imports whose CSS cascade the visual parity depends on.
// Svelte emits component CSS in import order; usage.css and the billing index (HomePage.css, user.css)
// define overlapping rules, so swapping these imports moves layout (8px on the dashboard).
import { describe, expect, it } from "vitest";

const SOURCES = import.meta.glob<string>("/src/features/*/ui/*Page.svelte", { query: "?raw", import: "default", eager: true });

const importOrder = (file: string, features: string[]): string[] => {
  const src = SOURCES[file];
  if (src === undefined) throw new Error(`${file} not found`);
  return features
    .map((f) => ({ f, at: src.search(new RegExp(`from "\\.\\./\\.\\./${f}"`)) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((x) => x.f);
};

// Each entry pins the order verified against the React prototype by the visual parity suite.
const PAGES: [string, string[]][] = [
  ["/src/features/dashboard/ui/DashboardPage.svelte", ["usage", "billing"]],
  ["/src/features/smart-routing/ui/SmartRoutingPage.svelte", ["billing", "usage"]],
];

describe("cross-feature CSS import order", () => {
  it.each(PAGES)("%s imports %j in that order", (file, expected) => {
    expect(importOrder(file, ["usage", "billing"])).toEqual(expected);
  });
});
