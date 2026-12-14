// API of the API keys page; reads go through createApiResource (shared/application).
import { apiDelete, apiPost } from "../../../shared/data/apiClient";

export const KEYS_PATH = "/api/v1/me/keys";
export const CONFIG_PATH = "/api/v1/me/config";
export const PROFILE_PATH = "/api/v1/me/profile";
export const MODELS_PATH = "/api/v1/me/models";

// The response carries the full secret once; the caller shows it and keeps it nowhere else.
export const postKey = (body: Record<string, unknown>): Promise<{ key: string }> => apiPost<{ key: string }>(KEYS_PATH, body);
export const revokeKeyById = (id: string): Promise<unknown> => apiDelete(`${KEYS_PATH}/${id}`);
export const removeKeyById = (id: string): Promise<unknown> => apiDelete(`${KEYS_PATH}/${id}/remove`);
