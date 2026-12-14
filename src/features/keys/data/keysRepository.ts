// API of the API keys page; reads go through createApiResource (shared/application).
import { apiDelete, apiPost } from "../../../shared/data/apiClient";
import { CONFIG_PATH, KEYS_PATH, MODELS_PATH } from "../../../shared/data/apiPaths";

export { CONFIG_PATH, KEYS_PATH, MODELS_PATH };

// The response carries the full secret once; the caller shows it and keeps it nowhere else.
export const postKey = (body: Record<string, unknown>): Promise<{ key: string }> => apiPost<{ key: string }>(KEYS_PATH, body);
export const revokeKeyById = (id: string): Promise<unknown> => apiDelete(`${KEYS_PATH}/${id}`);
export const removeKeyById = (id: string): Promise<unknown> => apiDelete(`${KEYS_PATH}/${id}/remove`);
