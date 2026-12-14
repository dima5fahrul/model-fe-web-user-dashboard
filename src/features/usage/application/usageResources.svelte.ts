// Reads of the usage page: the data of each tab and the key/model filter options.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import type { MeLogDetail, MeLogs, MeUsage, MeUsagePerformance, MeUsageProviders } from "../../../shared/domain/me";
import { FILTER_OPTIONS_PATH, logDetailPath, performancePath, providersPath, usagePath } from "../data/usageRepository";
import type { FilterOptions } from "../domain/usage";
import { keepLatest } from "./keepLatest.svelte";

export const createUsage = (qs: () => string | null): ApiResource<MeUsage> => createApiResource<MeUsage>(() => {
  const q = qs();
  return q === null ? null : usagePath(q);
});

export const createProviders = (qs: () => string | null): ApiResource<MeUsageProviders> => createApiResource<MeUsageProviders>(() => {
  const q = qs();
  return q === null ? null : providersPath(q);
});

export const createPerformance = (qs: () => string | null): ApiResource<MeUsagePerformance> => createApiResource<MeUsagePerformance>(() => {
  const q = qs();
  return q === null ? null : performancePath(q);
});

export const createLogDetail = (id: () => string): ApiResource<MeLogDetail> => createApiResource<MeLogDetail>(() => logDetailPath(id()));

export function createFilterOptions(): { readonly value: FilterOptions | null } {
  const res = createApiResource<MeLogs>(() => FILTER_OPTIONS_PATH);
  // An answer without filter_options keeps the last options (the prototype only sets them when present).
  return keepLatest<FilterOptions>(() => (res.data?.filter_options ? { models: res.data.filter_options.models, keys: res.data.filter_options.keys } : null));
}
