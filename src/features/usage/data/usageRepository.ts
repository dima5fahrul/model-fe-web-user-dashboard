// API paths of the usage pages; the reads go through createApiResource (shared/application).
export const USAGE_BOOT_PATH = "/api/v1/me/usage?days=1";
// One log row is enough to get the key and model filter options.
export const FILTER_OPTIONS_PATH = "/api/v1/me/logs?page=1&page_size=1";
export const usagePath = (qs: string): string => `/api/v1/me/usage?${qs}`;
export const providersPath = (qs: string): string => `/api/v1/me/usage/providers?${qs}`;
export const performancePath = (qs: string): string => `/api/v1/me/usage/performance?${qs}`;
export const logDetailPath = (id: string): string => `/api/v1/me/logs/${id}`;
