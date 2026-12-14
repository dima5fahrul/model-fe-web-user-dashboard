// Read and save of the profile page.
import type { ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { MeProfile } from "../../../shared/domain/me";
import { locale } from "../../../shared/i18n/locale.svelte";
import { patchProfile } from "../data/profileRepository";

// Same query as the shell's profile: reload() here also refreshes the sidebar chip
// (replaces the prototype's PROFILE_CHANGED event).
export { createProfile } from "../../../shared/application/profile.svelte";

// null on success, else the message to show.
export async function saveName(profile: ApiResource<MeProfile>, name: string): Promise<string | null> {
  try {
    await patchProfile(name.trim());
    await profile.reload();
    return null;
  } catch (err) {
    return err instanceof ApiError ? locale.feedback(err.code) : locale.ui("Could not save changes. Try again.");
  }
}
