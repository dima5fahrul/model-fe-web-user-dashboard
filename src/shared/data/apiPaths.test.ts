import { describe, expect, it } from "vitest";

const SOURCES = import.meta.glob<string>(["/src/features/**/*.ts", "/src/features/**/*.svelte", "!**/*.test.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("shared API paths", () => {
  it("no feature defines its own literal for a path shared across features (use shared/data/apiPaths)", () => {
    const shared = ['/api/v1/me/billing"', '/api/v1/me/keys"', '/api/v1/me/config"', '/api/v1/me/models"', '/api/v1/me/profile"', "/api/v1/org/${"];
    expect(Object.keys(SOURCES).length).toBeGreaterThan(50);
    const offenders = Object.entries(SOURCES).filter(([, src]) => shared.some((s) => src.includes(s))).map(([f]) => f);
    expect(offenders).toEqual([]);
  });
});
