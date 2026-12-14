// The signed-in user's profile as a shared, cached resource (the shell's chip, the pages that
// need the name or the company role). A reload() anywhere refreshes every reader.
import type { MeProfile } from "../domain/me";
import { PROFILE_PATH } from "../data/profile";
import { createApiResource, type ApiResource } from "./resource.svelte";

export const createProfile = (): ApiResource<MeProfile> => createApiResource<MeProfile>(() => PROFILE_PATH);
