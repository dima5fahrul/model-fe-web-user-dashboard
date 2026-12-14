import { afterEach, describe, expect, it, vi } from "vitest";
import { TOKEN_KEY, clearToken, getToken, onTokenChangedElsewhere, setToken } from "./token";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("token", () => {
  it("remember=true stores in localStorage only", () => {
    sessionStorage.setItem(TOKEN_KEY, "old");
    setToken("a", true);
    expect(localStorage.getItem("ai_gateway_token")).toBe("a");
    expect(sessionStorage.getItem("ai_gateway_token")).toBeNull();
  });

  it("remember=false stores in sessionStorage only", () => {
    setToken("a", true);
    setToken("b", false);
    expect(sessionStorage.getItem("ai_gateway_token")).toBe("b");
    expect(localStorage.getItem("ai_gateway_token")).toBeNull();
  });

  it("getToken prefers localStorage, clearToken clears both", () => {
    localStorage.setItem(TOKEN_KEY, "l");
    sessionStorage.setItem(TOKEN_KEY, "s");
    expect(getToken()).toBe("l");
    clearToken();
    expect(getToken()).toBeNull();
  });

  it("survives blocked storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(() => setToken("c", false)).not.toThrow();
    expect(getToken()).toBeNull();
  });

  it("notifies on storage events for the token key", () => {
    const handler = vi.fn();
    const off = onTokenChangedElsewhere(handler);
    window.dispatchEvent(new StorageEvent("storage", { key: "ai_gateway_token", oldValue: "a", newValue: "b" }));
    expect(handler).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new StorageEvent("storage", { key: "ai_gateway_token", oldValue: "a", newValue: "a" }));
    window.dispatchEvent(new StorageEvent("storage", { key: "other", oldValue: "a", newValue: "b" }));
    expect(handler).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new StorageEvent("storage", { key: null, oldValue: "a", newValue: null }));
    expect(handler).toHaveBeenCalledTimes(2);
    off();
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(handler).toHaveBeenCalledTimes(2);
  });
});
