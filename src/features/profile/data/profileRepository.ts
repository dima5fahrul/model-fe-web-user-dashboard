// API of the profile page; the read goes through createApiResource (shared/application).
import { apiPatch } from "../../../shared/data/apiClient";

import { PROFILE_PATH } from "../../../shared/data/profile";

export const patchProfile = (name: string): Promise<unknown> => apiPatch(PROFILE_PATH, { name });
