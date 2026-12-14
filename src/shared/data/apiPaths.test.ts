import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|svelte)$/.test(f) && !/\.test\.ts$/.test(f) ? [p] : [];
  });

describe("shared API paths", () => {
  it("no feature defines its own /api/ path literal for a shared resource", () => {
    const shared = ["/api/v1/me/billing\"", "/api/v1/me/keys\"", "/api/v1/me/config\"", "/api/v1/me/models\"", "/api/v1/me/profile\"", "/api/v1/org/${"];
    const offenders = walk("src/features").filter((f) => shared.some((s) => readFileSync(f, "utf8").includes(s)));
    expect(offenders).toEqual([]);
  });
});
