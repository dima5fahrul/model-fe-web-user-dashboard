// API of the company page (gateway /api/v1/org/:id); reads go through createApiResource (shared/application).
import { apiDelete, apiPatch, apiPost } from "../../../shared/data/apiClient";

export const PROFILE_PATH = "/api/v1/me/profile";
export const orgBase = (orgId: string): string => `/api/v1/org/${orgId}`;
export const unitsPath = (base: string): string => `${base}/units`;
export const keysPath = (base: string): string => `${base}/keys`;
export const modelsPath = (base: string): string => `${base}/models`;

export const postUnit = (base: string, name: string, parentId: string | undefined): Promise<unknown> =>
  apiPost(unitsPath(base), { name, parent_id: parentId });
export const patchUnit = (base: string, id: string, name: string): Promise<unknown> => apiPatch(`${unitsPath(base)}/${id}`, { name });
export const deleteUnit = (base: string, id: string): Promise<unknown> => apiDelete(`${unitsPath(base)}/${id}`);

// The response carries the full secret once; the caller shows it and keeps it nowhere else.
export const postOrgKey = (base: string, body: Record<string, unknown>): Promise<{ key: string }> => apiPost<{ key: string }>(keysPath(base), body);
export const patchOrgKeyLimits = (base: string, id: string, body: Record<string, unknown>): Promise<unknown> =>
  apiPatch(`${keysPath(base)}/${id}/limits`, body);
export const deleteOrgKey = (base: string, id: string, remove: boolean): Promise<unknown> =>
  apiDelete(`${keysPath(base)}/${id}${remove ? "/remove" : ""}`);
