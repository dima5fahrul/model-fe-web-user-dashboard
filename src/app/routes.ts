import type { Routes } from "sv-router";
import { AppLayout } from "../features/shell";
import { redirectToMe, requireAuth } from "../shared/routing/guards";
import Placeholder from "./Placeholder.svelte";

// Every page is its own chunk, fetched when its route is first opened. Pages are imported only
// here and only as `() => import(...)`: sv-router treats a route as lazy only when the function
// source contains `() => import(`, and a page also imported eagerly gets inlined so the route renders
// nothing (enforced by the "pages-only-lazy-from-routes" depcruise rule). The shell (AppLayout) stays
// in the entry bundle like in the prototype, so a signed-in first paint needs no extra request.
export const routes = {
  "/login": () => import("../features/auth/ui/LoginPage.svelte"),
  "/register": () => import("../features/auth/ui/RegisterPage.svelte"),
  "/": {
    layout: AppLayout,
    hooks: { beforeLoad: requireAuth },
    "/": { hooks: { beforeLoad: redirectToMe }, "/": Placeholder },
    "/me": () => import("../features/dashboard/ui/DashboardPage.svelte"),
    "/me/usage": () => import("../features/usage/ui/UsagePage.svelte"),
    // Same page as /me/usage, opened on the Logs tab (usageTab() reads the path).
    "/me/logs": () => import("../features/usage/ui/UsagePage.svelte"),
    "/me/models": () => import("../features/models/ui/ModelsPage.svelte"),
    "/me/billing": () => import("../features/billing/ui/BillingPage.svelte"),
    "/me/keys": () => import("../features/keys/ui/KeysPage.svelte"),
    "/me/guides": () => import("../features/guides/ui/GuidesPage.svelte"),
    "/me/smart-routing": () => import("../features/smart-routing/ui/SmartRoutingPage.svelte"),
    "/me/chat": () => import("../features/playground/ui/PlaygroundPage.svelte"),
    "/me/profile": () => import("../features/profile/ui/ProfilePage.svelte"),
    "/me/company": () => import("../features/company/ui/CompanyPage.svelte"),
    // One page for both libraries; it reads prompts or skills from the path (libraryKind()).
    "/me/prompts": () => import("../features/library/ui/LibraryPage.svelte"),
    "/me/skills": () => import("../features/library/ui/LibraryPage.svelte"),
    // Unknown paths sit inside the guarded group so a visitor without a token lands on /login.
    // sv-router accepts a nested group under a catch-all at runtime; its types only allow components.
    "*": { hooks: { beforeLoad: redirectToMe }, "/": Placeholder } as unknown as typeof Placeholder,
  },
} satisfies Routes;
