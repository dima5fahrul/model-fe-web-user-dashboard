import { describe, expect, test } from "vitest";
import type { MeConfig, MeProfile } from "../../shared/domain/me";
import { pageLabelFor, userNavFor } from "./navigation";

const base: MeProfile = { id: "u1", email: "m@acme.test", name: "Mina", customer_id: "cus_acme", customer_name: "Acme", is_platform_admin: false, organization: null };
const member = base;
const owner: MeProfile = { ...base, organization: { id: "org1", name: "Acme", status: "active" } };
const admin: MeProfile = { ...base, customer_id: null, customer_name: null, is_platform_admin: true };
const config = (smart: boolean): MeConfig => ({ gateway_base_url: "https://gw", smart_routing_module: smart, smart_routing: smart });

const paths = (profile: MeProfile | null, cfg: MeConfig | null) =>
  userNavFor(profile, cfg, "").groups.map((g) => `${g.title}: ${g.items.map((i) => i.to).join(" ")}`);

describe("userNavFor", () => {
  test("member, smart routing on", () => {
    expect(paths(member, config(true))).toEqual([
      "Overview: /me /me/usage /me/models /me/billing",
      "Developer: /me/keys /me/guides /me/smart-routing /me/chat",
      "Account: /me/profile",
      "Library: /me/prompts /me/skills",
    ]);
    expect(userNavFor(member, config(true), "").role).toBe("Member");
  });

  test("member, smart routing off (or config not loaded) hides Smart Routing", () => {
    const expected = [
      "Overview: /me /me/usage /me/models /me/billing",
      "Developer: /me/keys /me/guides /me/chat",
      "Account: /me/profile",
      "Library: /me/prompts /me/skills",
    ];
    expect(paths(member, config(false))).toEqual(expected);
    expect(paths(member, null)).toEqual(expected);
  });

  test("company owner: Company Management after Dashboard, no personal API keys", () => {
    expect(paths(owner, config(true))).toEqual([
      "Overview: /me /me/company /me/usage /me/models /me/billing",
      "Developer: /me/guides /me/smart-routing /me/chat",
      "Account: /me/profile",
      "Library: /me/prompts /me/skills",
    ]);
    expect(paths(owner, config(false))[1]).toBe("Developer: /me/guides /me/chat");
    expect(userNavFor(owner, null, "").role).toBe("Company owner");
  });

  test("platform admin: role Admin, member menu", () => {
    expect(paths(admin, config(false))).toEqual(paths(member, config(false)));
    expect(userNavFor(admin, config(true), "").role).toBe("Admin");
  });

  test("Back to admin link only with a URL", () => {
    expect(userNavFor(admin, null, "https://admin.test").adminLink).toBe("https://admin.test");
    expect(userNavFor(admin, null, "").adminLink).toBeNull();
  });

  test("before the profile loads: member menu, role Member", () => {
    expect(paths(null, null)).toEqual(paths(member, null));
    expect(userNavFor(null, null, "").role).toBe("Member");
  });
});

describe("pageLabelFor", () => {
  test("matches the menu entry, also Smart Routing while it is hidden, else Dashboard", () => {
    expect(pageLabelFor(userNavFor(member, null, ""), "/me/usage")).toBe("Usage & Logs");
    expect(pageLabelFor(userNavFor(member, config(false), ""), "/me/smart-routing")).toBe("Smart Routing");
    expect(pageLabelFor(userNavFor(owner, null, ""), "/me/company")).toBe("Company Management");
    expect(pageLabelFor(userNavFor(member, null, ""), "/me/company")).toBe("Dashboard");
    expect(pageLabelFor(userNavFor(member, null, ""), "/me/logs")).toBe("Dashboard");
  });
});
