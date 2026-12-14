// API paths read by the dashboard (the same ones the billing, keys and company pages use, so the cache is shared).
export const BILLING_PATH = "/api/v1/me/billing";
export const KEYS_PATH = "/api/v1/me/keys";
export const orgPath = (orgId: string): string => `/api/v1/org/${orgId}`;
