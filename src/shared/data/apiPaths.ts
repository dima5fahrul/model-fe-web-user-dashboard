// API paths read by more than one feature. Queries are cached by path string, so every reader must
// use these constants (never a local copy) to share one cached query.
export const BILLING_PATH = "/api/v1/me/billing";
export const KEYS_PATH = "/api/v1/me/keys";
export const CONFIG_PATH = "/api/v1/me/config";
export const MODELS_PATH = "/api/v1/me/models";
export const orgBase = (orgId: string): string => `/api/v1/org/${orgId}`;
