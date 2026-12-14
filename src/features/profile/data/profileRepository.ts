// API of the profile page; the read goes through createApiResource (shared/application).
import { apiPatch } from "../../../shared/data/apiClient";

export const PROFILE_PATH = "/api/v1/me/profile";
export const patchProfile = (name: string): Promise<unknown> => apiPatch(PROFILE_PATH, { name });
