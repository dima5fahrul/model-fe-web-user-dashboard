// User portal menu, the user branch of P:layout/AppLayout.tsx (USER_NAV, COMPANY_ITEM, userGroups).
import { ownedCompany, type MeConfig, type MeProfile } from "../../shared/domain/me";
import type { UiMessage } from "../../shared/i18n/messages";
import type { IconName } from "../../shared/ui/icons";

export interface NavItem { to: string; label: UiMessage; icon: IconName; end?: boolean }
export interface NavGroup { title: UiMessage; items: NavItem[] }

export const USER_NAV: NavGroup[] = [
  { title: "Overview", items: [
    { to: "/me", label: "Dashboard", icon: "home", end: true },
    { to: "/me/usage", label: "Usage & Logs", icon: "activity" },
    { to: "/me/models", label: "Models & pricing", icon: "layers" },
    { to: "/me/billing", label: "Billing & top up", icon: "fileText" },
  ] },
  { title: "Developer", items: [
    { to: "/me/keys", label: "API keys", icon: "key" },
    { to: "/me/guides", label: "Integration guides", icon: "puzzle" },
    { to: "/me/smart-routing", label: "Smart Routing", icon: "route" },
    { to: "/me/chat", label: "Playground", icon: "sparkles" },
  ] },
  { title: "Account", items: [
    { to: "/me/profile", label: "Profile", icon: "user" },
  ] },
  { title: "Library", items: [
    { to: "/me/prompts", label: "Prompts", icon: "fileText" },
    { to: "/me/skills", label: "Skills", icon: "boxes" },
  ] },
];

// Shown to company owners only, in the Overview section.
export const COMPANY_ITEM: NavItem = { to: "/me/company", label: "Company Management", icon: "network" };

export type UserRole = "Admin" | "Company owner" | "Member";

export interface UserNav {
  /** Menu sections as shown (Smart Routing only when the gateway has it on for users). */
  groups: NavGroup[];
  /** Every page of the menu before the Smart Routing filter; the breadcrumb looks pages up here. */
  pages: NavItem[];
  /** Label of the profile chip, passed through ui(). */
  role: UserRole;
  /** "Back to admin" target, null when the link is hidden. */
  adminLink: string | null;
}

// adminUrl: VITE_ADMIN_PANEL_URL when the session is a platform admin, otherwise "" (link hidden).
export function userNavFor(profile: MeProfile | null, config: MeConfig | null, adminUrl: string): UserNav {
  const ownsCompany = !!ownedCompany(profile);
  const smartForUsers = config?.smart_routing ?? false;
  const owned = USER_NAV.map((g) => {
    if (!ownsCompany) return g;
    // An owner's API keys live under Company Management, so the personal entry is left out.
    const items = g.items.filter((i) => i.to !== "/me/keys");
    // Right after Dashboard, the first entry of the Overview section.
    return { ...g, items: g.title === "Overview" ? [items[0], COMPANY_ITEM, ...items.slice(1)] : items };
  });
  const groups = owned.map((g) => ({ ...g, items: g.items.filter((i) => i.to !== "/me/smart-routing" || smartForUsers) }));
  const role: UserRole = profile?.is_platform_admin ? "Admin" : ownsCompany ? "Company owner" : "Member";
  return { groups, pages: owned.flatMap((g) => g.items), role, adminLink: adminUrl || null };
}

// Breadcrumb label for the current path: the matching menu entry, "Dashboard" otherwise.
export function pageLabelFor(nav: UserNav, pathname: string): UiMessage {
  return nav.pages.find((i) => i.to === pathname)?.label ?? "Dashboard";
}
