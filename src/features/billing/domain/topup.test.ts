import { describe, expect, it } from "vitest";
import { isValidTopup, pageCount, presetGroups, TX_PAGE_SIZE } from "./topup";

describe("presetGroups", () => {
  it("drops amounts outside min/max", () => {
    expect(presetGroups(25, 1000)).toEqual({ single: [25, 50, 100], bulk: [500, 1000] });
  });
});

describe("isValidTopup", () => {
  it("needs a finite amount inside the range", () => {
    expect(isValidTopup(NaN, 10, 100)).toBe(false);
    expect(isValidTopup(10, 10, 100)).toBe(true);
    expect(isValidTopup(100, 10, 100)).toBe(true);
    expect(isValidTopup(101, 10, 100)).toBe(false);
    expect(isValidTopup(9.99, 10, 100)).toBe(false);
  });
});

describe("pageCount", () => {
  it("is at least one page of 20", () => {
    expect(TX_PAGE_SIZE).toBe(20);
    expect(pageCount(0)).toBe(1);
    expect(pageCount(20)).toBe(1);
    expect(pageCount(21)).toBe(2);
  });
});
