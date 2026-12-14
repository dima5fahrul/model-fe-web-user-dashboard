// Reads of the usage page: the Usage tab data and the key/model filter options.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import type { MeLogs, MeUsage } from "../../../shared/domain/me";
import { FILTER_OPTIONS_PATH, usagePath } from "../data/usageRepository";
import type { FilterOptions } from "../domain/usage";

export const createUsage = (qs: () => string | null): ApiResource<MeUsage> => createApiResource<MeUsage>(() => {
  const q = qs();
  return q === null ? null : usagePath(q);
});

export function createFilterOptions(): { readonly value: FilterOptions | null } {
  const res = createApiResource<MeLogs>(() => FILTER_OPTIONS_PATH);
  const value = $derived<FilterOptions | null>(res.data?.filter_options ? { models: res.data.filter_options.models, keys: res.data.filter_options.keys } : null);
  return { get value() { return value; } };
}
