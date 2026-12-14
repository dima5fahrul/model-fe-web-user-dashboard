// Data and actions of the portal shell: the signed-in user's profile and the gateway config
// (both shared, cached resources), the collapsed sidebar preference, sign-out.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import { queryClient } from "../../../shared/application/queryClient";
import { session } from "../../../shared/application/session.svelte";
import { goTo, reloadPage } from "../../../shared/data/browser";
import { readStorage, writeStorage } from "../../../shared/data/storage";
import type { MeConfig, MeProfile } from "../../../shared/domain/me";
import { PROFILE_PATH } from "../../../shared/data/profile";
import { createProfile } from "../../../shared/application/profile.svelte";

import { CONFIG_PATH } from "../../../shared/data/apiPaths";
const COLLAPSED_KEY = "ai_gateway_sidebar_collapsed";

// Call during component init (the resources live as long as the component).
export function createShellData(): { profile: ApiResource<MeProfile>; config: ApiResource<MeConfig> } {
  return {
    profile: createProfile(),
    config: createApiResource<MeConfig>(() => CONFIG_PATH),
  };
}

// Replaces the prototype's PROFILE_CHANGED event: after a profile edit the shell's chip refetches.
export async function reloadProfile(): Promise<void> {
  await queryClient.refetchQueries({ queryKey: ["api", PROFILE_PATH] });
}

// "Back to admin" target: only for a platform admin session and only when the env is set.
export function adminPanelUrl(): string {
  return session.isPlatformAdmin ? (import.meta.env.VITE_ADMIN_PANEL_URL ?? "") : "";
}

export function loadCollapsed(): boolean {
  return readStorage("local", COLLAPSED_KEY) === "1";
}

export function saveCollapsed(collapsed: boolean): void {
  writeStorage("local", COLLAPSED_KEY, collapsed ? "1" : "0");
}

export function signOut(): void {
  session.signOut();
  goTo(`${import.meta.env.BASE_URL}login`);
}

// Another tab signed in or out: reload so no other account's data stays on screen.
export function reloadWhenSessionChangesElsewhere(): () => void {
  return session.watchElsewhere(reloadPage);
}
