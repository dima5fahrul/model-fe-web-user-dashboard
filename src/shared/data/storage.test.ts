import { afterEach, describe, expect, it, vi } from "vitest";
import { readStorage, removeStorage, writeStorage } from "./storage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("storage", () => {
  it("reads, writes and removes", () => {
    writeStorage("local", "k", "v");
    expect(readStorage("local", "k")).toBe("v");
    removeStorage("local", "k");
    expect(readStorage("local", "k")).toBeNull();
  });

  it("swallows blocked storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(readStorage("local", "k")).toBeNull();
    expect(() => writeStorage("local", "k", "v")).not.toThrow();
    expect(() => removeStorage("session", "k")).not.toThrow();
  });
});
