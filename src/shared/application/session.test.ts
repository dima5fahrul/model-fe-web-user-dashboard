import { afterEach, describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "../data/token";
import { queryClient } from "./queryClient";
import { session } from "./session.svelte";

const jwt = (payload: object) => `h.${btoa(JSON.stringify(payload))}.s`;

afterEach(() => {
  session.signOut();
  localStorage.clear();
  sessionStorage.clear();
});

describe("session", () => {
  it("signIn stores the token per 'remember me' and empties the cache", () => {
    queryClient.setQueryData(["api", "/api/v1/me/profile"], { name: "other" });
    session.signIn("t", false);
    expect(sessionStorage.getItem(TOKEN_KEY)).toBe("t");
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(session.isAuthenticated).toBe(true);
    expect(session.token).toBe("t");
  });

  it("signOut clears the token and the cache", () => {
    session.signIn("t", true);
    queryClient.setQueryData(["api", "/api/v1/me/profile"], {});
    session.signOut();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(session.isAuthenticated).toBe(false);
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it("derives isPlatformAdmin from the token payload", () => {
    session.signIn(jwt({ sub: "a" }), true);
    expect(session.isPlatformAdmin).toBe(true);
    session.signIn(jwt({ sub: "a", customer_id: "c" }), true);
    expect(session.isPlatformAdmin).toBe(false);
  });

  it("calls watchElsewhere on a storage event from another tab", () => {
    const onChange = vi.fn();
    const stop = session.watchElsewhere(onChange);
    window.dispatchEvent(new StorageEvent("storage", { key: TOKEN_KEY, oldValue: null, newValue: "x" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
    window.dispatchEvent(new StorageEvent("storage", { key: TOKEN_KEY, oldValue: "x", newValue: null }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
