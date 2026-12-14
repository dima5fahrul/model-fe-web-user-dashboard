import { describe, expect, it } from "vitest";
import { nameTooShort, unchanged } from "./profile";

describe("profile name", () => {
  it("needs at least 2 characters once trimmed", () => {
    expect(nameTooShort(" a ")).toBe(true);
    expect(nameTooShort("ab")).toBe(false);
  });
  it("is unchanged when the trimmed draft equals the saved name", () => {
    expect(unchanged(" Mina ", "Mina")).toBe(true);
    expect(unchanged("Mina M", "Mina")).toBe(false);
    expect(unchanged("Mina", "Mina")).toBe(true);
  });
});
