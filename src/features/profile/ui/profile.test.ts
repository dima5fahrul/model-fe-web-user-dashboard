import { afterEach, beforeEach, expect, test, vi } from "vitest";

// Saving the profile reloads the shared profile query, so the shell's chip shows the new name
// (the prototype fired PROFILE_CHANGED for this).
const fetchMock = vi.fn();
const TOKEN = `h.${btoa(JSON.stringify({ sub: "u1", customer_id: "cus_acme" })).replace(/=+$/, "")}.s`;
let name = "Mina";
const profile = () => ({ id: "u1", email: "m@acme.test", name, customer_id: "cus_acme", customer_name: "Acme", is_platform_admin: false, organization: null });
const ok = (data: unknown) => new Response(JSON.stringify({ data, error: null }), { status: 200, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  localStorage.setItem("ai_gateway_lang", "en");
  localStorage.setItem("ai_gateway_token", TOKEN);
  name = "Mina";
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (path: string, init?: RequestInit) => {
    if (path === "/api/v1/me/profile" && init?.method === "PATCH") { name = (JSON.parse(init.body as string) as { name: string }).name; return ok(profile()); }
    if (path === "/api/v1/me/profile") return ok(profile());
    if (path === "/api/v1/me/config") return ok({ gateway_base_url: "https://gw", smart_routing_module: false, smart_routing: false });
    return new Response(JSON.stringify({ data: null, error: { code: "NOT_FOUND", message: path } }), { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  document.body.innerHTML = '<div id="root"></div>';
  history.replaceState(null, "", "/me/profile");
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);

test("saving the name refetches the profile and updates the shell chip", async () => {
  const { bootstrap } = await import("../../../app/bootstrap");
  const { unmount } = await import("svelte");
  const app = bootstrap(document.getElementById("root")!);
  await vi.waitFor(() => expect($(".profile-form input")).not.toBeNull());
  expect($(".app-user-chip span")?.textContent).toContain("Mina");
  const save = $<HTMLButtonElement>(".profile-form button[type=submit]")!;
  expect(save.disabled).toBe(true); // nothing changed yet

  const input = $<HTMLInputElement>(".profile-form input")!;
  input.value = "  Mina Baru ";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await vi.waitFor(() => expect(save.disabled).toBe(false));
  save.click();

  await vi.waitFor(() => expect($(".profile-saved")?.textContent).toContain("Profile saved."));
  const patch = fetchMock.mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === "PATCH");
  expect(JSON.parse((patch![1] as RequestInit).body as string)).toEqual({ name: "Mina Baru" });
  const profileGets = fetchMock.mock.calls.filter(([p, init]) => p === "/api/v1/me/profile" && !(init as RequestInit | undefined)?.method);
  expect(profileGets.length).toBe(2); // first load (shared by shell and page), then the reload
  expect($(".app-user-chip span")?.textContent).toContain("Mina Baru");
  expect($(".profile-who h2")?.textContent).toBe("Mina Baru");
  expect($<HTMLInputElement>(".profile-form input")!.value).toBe("Mina Baru");
  unmount(app);
});

test("a name under 2 characters is refused without a request", async () => {
  const { bootstrap } = await import("../../../app/bootstrap");
  const { unmount } = await import("svelte");
  const app = bootstrap(document.getElementById("root")!);
  await vi.waitFor(() => expect($(".profile-form input")).not.toBeNull());
  const input = $<HTMLInputElement>(".profile-form input")!;
  input.value = " M ";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  $<HTMLFormElement>(".profile-form")!.requestSubmit();
  await vi.waitFor(() => expect($(".profile-form .admin-error")?.textContent).toBe("Enter a name of 2 to 80 characters."));
  expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method === "PATCH")).toBe(false);
  unmount(app);
});
