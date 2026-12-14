// API of the Smart Routing page; reads go through createApiResource (shared/application).
import { apiPatch, apiPost } from "../../../shared/data/apiClient";
import type { DateRange } from "../../../shared/domain/dateRange";
import { KEYS_PATH } from "../../../shared/data/apiPaths";

export const SMART_PATH = "/api/v1/me/smart-routing";
export const statsPath = (r: DateRange): string => `${SMART_PATH}/stats?from=${r.from}&to=${r.to}`;

// The response carries the full secret once; the caller shows it and keeps it nowhere else.
export const postSmartKey = (body: Record<string, unknown>): Promise<{ key: string }> => apiPost<{ key: string }>(KEYS_PATH, body);
export const patchKeyLimits = (id: string, body: Record<string, unknown>): Promise<unknown> => apiPatch(`${KEYS_PATH}/${id}/limits`, body);
export const patchKeyRouting = (id: string, body: Record<string, unknown>): Promise<unknown> => apiPatch(`${KEYS_PATH}/${id}/routing`, body);
