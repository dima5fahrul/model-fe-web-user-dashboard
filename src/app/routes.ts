import type { Routes } from "sv-router";
import { redirectToMe, requireAuth } from "../shared/routing/guards";
import Placeholder from "./Placeholder.svelte";
import ShellPlaceholder from "./ShellPlaceholder.svelte";

// Login and register stay in the entry bundle so first paint needs no extra request.
// Every /me page is its own chunk, fetched when its route is first opened.
const page = () => import("./PagePlaceholder.svelte");

export const routes = {
  "/login": Placeholder,
  "/register": Placeholder,
  "/": {
    layout: ShellPlaceholder,
    hooks: { beforeLoad: requireAuth },
    "/": { hooks: { beforeLoad: redirectToMe }, "/": Placeholder },
    "/me": page,
    "/me/usage": page,
    "/me/logs": page,
    "/me/models": page,
    "/me/billing": page,
    "/me/keys": page,
    "/me/guides": page,
    "/me/smart-routing": page,
    "/me/chat": page,
    "/me/profile": page,
    "/me/company": page,
    "/me/prompts": page,
    "/me/skills": page,
    // Unknown paths sit inside the guarded group so a visitor without a token lands on /login.
    // sv-router accepts a nested group under a catch-all at runtime; its types only allow components.
    "*": { hooks: { beforeLoad: redirectToMe }, "/": Placeholder } as unknown as typeof Placeholder,
  },
} satisfies Routes;
