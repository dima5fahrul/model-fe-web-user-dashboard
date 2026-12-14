import { afterEach, beforeEach, expect, test, vi } from "vitest";

// Company tabs in the URL (P:CompanyPage): picking a tab keeps only ?tab=, and the removed billing
// tab sends old links to /me/billing without leaving a history entry.
const TOKEN = `h.${btoa(JSON.stringify({ sub: "u1", customer_id: "cus_acme" })).replace(/=+$/, "")}.s`;
const ok = (data: unknown) => new Response(JSON.stringify({ data, error: null }), { status: 200, headers: { "Content-Type": "application/json" } });
const profile = { id: "u1", email: "o@acme.test", name: "Oscar", customer_id: "cus_acme", customer_name: "Acme", is_platform_admin: false, organization: { id: "org_acme", name: "Acme Corp", status: "active" } };
const overview = { organization: { id: "org_acme", name: "Acme Corp", status: "active", balance_usd: 100, spent_usd: 5, active_keys: 2 } };

beforeEach(() => {
  vi.resetModules();
  Element.prototype.scrollTo = () => {}; // not implemented by jsdom
  localStorage.clear();
  localStorage.setItem("ai_gateway_lang", "en");
  localStorage.setItem("ai_gateway_token", TOKEN);
  vi.stubGlobal("fetch", vi.fn(async (path: string) => {
    if (path === "/api/v1/me/profile") return ok(profile);
    if (path === "/api/v1/me/config") return ok({ gateway_base_url: "https://gw", smart_routing_module: false, smart_routing: false });
    if (path === "/api/v1/org/org_acme") return ok(overview);
    if (path.includes("/transactions")) return ok({ items: [], total: 0 });
    if (path.startsWith("/api/v1/org/org_acme/")) return ok([]);
    return new Response(JSON.stringify({ data: null, error: { code: "NOT_FOUND", message: path } }), { status: 404 });
  }));
  document.body.innerHTML = '<div id="root"></div>';
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const tabButton = (text: string) => [...document.querySelectorAll<HTMLButtonElement>(".org-tabs-row button")].find((b) => b.textContent?.trim() === text)!;

async function start(url: string) {
  history.replaceState(null, "", url);
  const { bootstrap } = await import("../../../app/bootstrap");
  const { unmount } = await import("svelte");
  const app = bootstrap(document.getElementById("root")!);
  return () => unmount(app);
}

test("picking a tab keeps only ?tab= and adds a history entry", async () => {
  const stop = await start("/me/company?tab=keys&unit=u_eng&q=x");
  await vi.waitFor(() => expect($(".org-tabs-row button")).not.toBeNull());
  const before = history.length;
  tabButton("Overview").click();
  await vi.waitFor(() => expect(location.search).toBe("?tab=overview"));
  expect(location.pathname).toBe("/me/company");
  expect(history.length).toBe(before + 1);
  tabButton("Structure").click();
  await vi.waitFor(() => expect(location.search).toBe(""));
  expect(location.pathname).toBe("/me/company");
  stop();
});

test("?tab=billing redirects to /me/billing, replacing the entry", async () => {
  const before = history.length;
  const stop = await start("/me/company?tab=billing");
  await vi.waitFor(() => expect(location.pathname).toBe("/me/billing"));
  expect(location.search).toBe("");
  expect(history.length).toBe(before);
  stop();
});
