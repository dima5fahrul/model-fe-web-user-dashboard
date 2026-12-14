import { afterEach, beforeEach, expect, test, vi } from "vitest";

const fetchMock = vi.fn();

const jwt = (claims: Record<string, unknown>) => `h.${btoa(JSON.stringify(claims)).replace(/=+$/, "")}.s`;
const MEMBER_TOKEN = jwt({ sub: "u1", customer_id: "cus_acme" });
const ADMIN_TOKEN = jwt({ sub: "u2" });

const profile = (over: Record<string, unknown> = {}) => ({ id: "u1", email: "m@acme.test", name: "Mina", customer_id: "cus_acme", customer_name: "Acme", is_platform_admin: false, organization: null, ...over });
const config = (smart: boolean) => ({ gateway_base_url: "https://gw", smart_routing_module: smart, smart_routing: smart });

function serve(data: Record<string, unknown>): void {
  fetchMock.mockImplementation(async (path: string) => {
    const key = String(path).split("?")[0];
    if (!(key in data)) return new Response(JSON.stringify({ data: null, error: { code: "NOT_FOUND", message: key } }), { status: 404 });
    return new Response(JSON.stringify({ data: data[key], error: null }), { status: 200, headers: { "Content-Type": "application/json" } });
  });
}

// The page each test waits for under the shell: /me is the dashboard.
const DASHBOARD = ".admin-page.dash-page";

async function start(url: string, token: string, ready: string) {
  localStorage.setItem("ai_gateway_token", token);
  history.replaceState(null, "", url);
  const { bootstrap } = await import("../../../app/bootstrap");
  const { unmount } = await import("svelte");
  const app = bootstrap(document.getElementById("root")!);
  // Profile loaded (the chip's initial is "?" before) and the lazy page rendered (its own selector).
  await vi.waitFor(() => {
    expect(document.querySelector(".app-user-chip b")?.textContent).toMatch(/^[^?]$/);
    expect(document.querySelector(ready)).not.toBeNull();
  });
  return () => unmount(app);
}

const $ = (s: string) => document.querySelector<HTMLElement>(s);
const navPaths = () => [...document.querySelectorAll<HTMLAnchorElement>(".app-nav a")].map((a) => a.getAttribute("href"));

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("ai_gateway_lang", "en");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  document.body.innerHTML = '<div id="root"></div>';
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

test("member: menu, active link, breadcrumb, profile chip, no admin link", async () => {
  serve({
    "/api/v1/me/profile": profile(), "/api/v1/me/config": config(true),
    "/api/v1/me/billing": { balance_usd: 10, demo_mode: false, topup_presets: [10], min_topup_usd: 10, max_topup_usd: 100, total_topup_usd: 10, total_spent_usd: 0, low_balance: false },
    "/api/v1/me/billing/transactions": { total: 0, page: 1, page_size: 20, items: [] },
  });
  const stop = await start("/me/billing", MEMBER_TOKEN, ".admin-page .billing");
  await vi.waitFor(() => expect(navPaths()).toContain("/me/smart-routing"));
  expect(navPaths()).toEqual(["/me/chat", "/me", "/me/usage", "/me/models", "/me/billing", "/me/keys", "/me/guides", "/me/smart-routing", "/me/chat", "/me/profile", "/me/prompts", "/me/skills"]);
  const active = [...document.querySelectorAll('[aria-current="page"]')].map((a) => `${a.getAttribute("href")} ${a.className}`);
  expect(active).toEqual(["/me/billing app-nav-link active"]);
  expect($(".app-breadcrumb strong")?.textContent).toBe("Billing & top up");
  expect($(".app-user-chip b")?.textContent).toBe("M");
  expect($(".app-user-chip small")?.textContent).toBe("Member");
  expect($(".app-collapse-toggle")).toBeNull();
  stop();
});

test("owner without smart routing: Company Management, no API keys, no Smart Routing", async () => {
  serve({ "/api/v1/me/profile": profile({ organization: { id: "o", name: "Acme", status: "active" } }), "/api/v1/me/config": config(false) });
  const stop = await start("/me/company", MEMBER_TOKEN, ".admin-page .org-tabs-row");
  await vi.waitFor(() => expect(navPaths()).toContain("/me/company"));
  expect(navPaths()).not.toContain("/me/keys");
  expect(navPaths()).not.toContain("/me/smart-routing");
  expect($(".app-user-chip small")?.textContent).toBe("Company owner");
  expect($('.app-nav [aria-current="page"]')?.getAttribute("href")).toBe("/me/company");
  stop();
});

test("owner opening /me/keys lands on the company keys tab", async () => {
  const organization = { id: "o", name: "Acme", address: "Jl. A", pic_name: "Oscar", pic_phone: "1", balance_usd: 5, status: "active", created_at: "2026-01-01T00:00:00Z", active_keys: 1, spent_usd: 0, owner_email: "o@acme.test" };
  serve({
    "/api/v1/me/profile": profile({ organization: { id: "o", name: "Acme", status: "active" } }), "/api/v1/me/config": config(false),
    "/api/v1/org/o": { organization, demo_topup: false, min_topup_usd: 10, max_topup_usd: 100 },
    "/api/v1/org/o/units": [],
    "/api/v1/org/o/keys": [{ id: "k1", name: "Server", key_prefix: "mdx_k1", status: "active", created_at: "2026-11-01T00:00:00Z", last_used_at: null, expires_at: null, quota_usd: null, quota_spent_usd: 0 }],
  });
  const stop = await start("/me/keys", MEMBER_TOKEN, ".org-keys .user-list-row");
  expect(location.pathname + location.search).toBe("/me/company?tab=keys");
  expect($('.org-tabs-row button[aria-pressed="true"]')?.textContent).toBe("API keys");
  expect($(".org-keys .user-list-row strong")?.textContent).toBe("Server");
  expect($(".org-keys .user-muted")?.textContent).toBe("No unit");
  stop();
});

test("platform admin: Back to admin only when VITE_ADMIN_PANEL_URL is set", async () => {
  vi.stubEnv("VITE_ADMIN_PANEL_URL", "https://admin.modexa.test/");
  serve({ "/api/v1/me/profile": profile({ customer_id: null, is_platform_admin: true }), "/api/v1/me/config": config(false) });
  const stop = await start("/me", ADMIN_TOKEN, DASHBOARD);
  expect($(".app-user-chip small")?.textContent).toBe("Admin");
  expect($("a.app-collapse-toggle")?.getAttribute("href")).toBe("https://admin.modexa.test/");
  expect($("a.app-collapse-toggle")?.textContent?.trim()).toBe("Back to admin");
  stop();
});

test("platform admin without VITE_ADMIN_PANEL_URL, member with it: no link", async () => {
  vi.stubEnv("VITE_ADMIN_PANEL_URL", "");
  serve({ "/api/v1/me/profile": profile({ customer_id: null, is_platform_admin: true }), "/api/v1/me/config": config(false) });
  let stop = await start("/me", ADMIN_TOKEN, DASHBOARD);
  expect($(".app-collapse-toggle")).toBeNull();
  stop();
  vi.resetModules();
  document.body.innerHTML = '<div id="root"></div>';
  vi.stubEnv("VITE_ADMIN_PANEL_URL", "https://admin.modexa.test/");
  serve({ "/api/v1/me/profile": profile(), "/api/v1/me/config": config(false) });
  stop = await start("/me", MEMBER_TOKEN, DASHBOARD);
  expect($(".app-collapse-toggle")).toBeNull();
  stop();
});

test("collapse toggle is remembered; mobile menu opens and closes on Escape", async () => {
  serve({ "/api/v1/me/profile": profile(), "/api/v1/me/config": config(false) });
  const stop = await start("/me", MEMBER_TOKEN, DASHBOARD);
  $(".app-brand-collapse")!.click();
  await vi.waitFor(() => expect($(".app-sidebar")?.classList.contains("collapsed")).toBe(true));
  expect(localStorage.getItem("ai_gateway_sidebar_collapsed")).toBe("1");
  expect($(".app-brand-collapse")?.getAttribute("aria-expanded")).toBe("false");
  $(".app-menu-toggle")!.click();
  await vi.waitFor(() => expect($(".app-sidebar")?.classList.contains("open")).toBe(true));
  expect($(".app-sidebar-backdrop")).not.toBeNull();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await vi.waitFor(() => expect($(".app-sidebar")?.classList.contains("open")).toBe(false));
  expect(document.activeElement).toBe($(".app-menu-toggle"));
  stop();
});

test("a profile reload (Task 19) refreshes the chip", async () => {
  serve({ "/api/v1/me/profile": profile(), "/api/v1/me/config": config(false) });
  const stop = await start("/me", MEMBER_TOKEN, DASHBOARD);
  serve({ "/api/v1/me/profile": profile({ name: "Nadia" }), "/api/v1/me/config": config(false) });
  const { reloadProfile } = await import("../index");
  await reloadProfile();
  await vi.waitFor(() => expect($(".app-user-chip b")?.textContent).toBe("N"));
  stop();
});

test("log out clears the token in both storages and goes to the login page", async () => {
  const goTo = vi.fn();
  vi.doMock("../../../shared/data/browser", () => ({ goTo, reloadPage: vi.fn() }));
  serve({ "/api/v1/me/profile": profile(), "/api/v1/me/config": config(false) });
  sessionStorage.setItem("ai_gateway_token", MEMBER_TOKEN);
  const stop = await start("/me", MEMBER_TOKEN, DASHBOARD);
  $(".app-logout-button")!.click();
  expect(localStorage.getItem("ai_gateway_token")).toBeNull();
  expect(sessionStorage.getItem("ai_gateway_token")).toBeNull();
  expect(goTo).toHaveBeenCalledWith("/login");
  stop();
  vi.doUnmock("../../../shared/data/browser");
});

test("a token change in another tab reloads the page", async () => {
  const reloadPage = vi.fn();
  vi.doMock("../../../shared/data/browser", () => ({ goTo: vi.fn(), reloadPage }));
  serve({ "/api/v1/me/profile": profile(), "/api/v1/me/config": config(false) });
  const stop = await start("/me", MEMBER_TOKEN, DASHBOARD);
  window.dispatchEvent(new StorageEvent("storage", { key: "ai_gateway_lang", oldValue: "en", newValue: "id" }));
  expect(reloadPage).not.toHaveBeenCalled();
  window.dispatchEvent(new StorageEvent("storage", { key: "ai_gateway_token", oldValue: MEMBER_TOKEN, newValue: null }));
  expect(reloadPage).toHaveBeenCalledTimes(1);
  stop();
  vi.doUnmock("../../../shared/data/browser");
});
