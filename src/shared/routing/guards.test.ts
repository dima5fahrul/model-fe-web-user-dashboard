import { Navigation } from "sv-router";
import { afterEach, describe, expect, it } from "vitest";
import { session } from "../application/session.svelte";
import { requireAuth } from "./guards";
import "./router";

afterEach(() => {
  session.signOut();
});

describe("requireAuth", () => {
  it("redirects to /login without a token", async () => {
    let thrown: unknown;
    try { requireAuth(); } catch (e) { thrown = e; }
    expect(thrown).toBeInstanceOf(Promise);
    const nav = await (thrown as Promise<unknown>);
    expect(nav).toBeInstanceOf(Navigation);
    expect(location.pathname).toBe("/login");
  });

  it("lets the route load with a token", () => {
    session.signIn("tok", false);
    expect(() => requireAuth()).not.toThrow();
  });
});
