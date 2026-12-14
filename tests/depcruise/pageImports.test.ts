// @vitest-environment node
// Proves the page import rules of .dependency-cruiser.cjs reject the T6 mistakes.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { cruise } from "dependency-cruiser";
import { expect, test } from "vitest";

const config = createRequire(import.meta.url)(resolve(import.meta.dirname, "../../.dependency-cruiser.cjs"));
const baseDir = resolve(import.meta.dirname, "fixture");

test("eager page imports and page imports outside routes.ts (except tests) are violations, also under ui/ subfolders", async () => {
  const { tsConfig: _ignored, ...options } = config.options;
  const result = await cruise(["src"], { ...options, baseDir, validate: true, ruleSet: { forbidden: config.forbidden } });
  const output = typeof result.output === "string" ? JSON.parse(result.output) : result.output;
  const found = output.summary.violations.map((v: { rule: { name: string }; from: string; to: string }) => `${v.rule.name} ${v.from} -> ${v.to}`).sort();
  expect(found).toEqual([
    "pages-only-from-routes src/app/lazyOnly.ts -> src/features/demo/ui/DemoPage.svelte",
    "pages-only-from-routes src/features/demo/index.ts -> src/features/demo/ui/DemoPage.svelte",
    "pages-only-from-routes src/features/demo/index.ts -> src/features/demo/ui/nested/NestedPage.svelte",
    "pages-only-lazy-from-routes src/app/routes.ts -> src/features/demo/ui/DemoPage.svelte",
    "pages-only-lazy-from-routes src/app/routes.ts -> src/features/demo/ui/nested/NestedPage.svelte",
  ]);
});
