import { describe, expect, it } from "vitest";
import { formatLimit, type MeBudget } from "./me";

describe("me", () => {
  const b = (limit_type: "cost" | "tokens", limit_value: number) => ({ limit_type, limit_value }) as MeBudget;
  it("formats limits", () => {
    expect(formatLimit(b("cost", 5), "en-US")).toBe("$5.00");
    expect(formatLimit(b("tokens", 2_500_000), "en-US")).toBe("2.5M");
  });
});
