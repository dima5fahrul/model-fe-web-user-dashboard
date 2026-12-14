// State of the logs tab: filters, search (debounced), page and page size, and the resulting read.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import type { DateRange } from "../../../shared/domain/dateRange";
import type { MeLogs } from "../../../shared/domain/me";
import { logsPath, logsSignature, pageResetter, type LogFilters, type PagePick } from "../domain/logs";
import { debounced } from "./debounced.svelte";
import { keepLatest } from "./keepLatest.svelte";

export type LogSelects = Omit<LogFilters, "q">;

export interface LogsQuery {
  readonly selects: LogSelects;
  text: string;
  readonly page: number;
  readonly pageSize: number;
  readonly logs: ApiResource<MeLogs>;
  readonly options: MeLogs["filter_options"] | null;
  setSelect(name: keyof LogSelects, value: string): void;
  setPage(page: number): void;
  setPageSize(size: number): void;
}

// The prototype debounces the search by 350 ms (P:pages/user/UserLogsTab.tsx).
export const SEARCH_DELAY = 350;

export function createLogsQuery(range: () => DateRange | null): LogsQuery {
  let selects = $state<LogSelects>({ model: "", tier: "", status: "", key: "" });
  let text = $state("");
  const q = debounced(() => text.trim(), SEARCH_DELAY);
  const filters = $derived<LogFilters>({ ...selects, q: q.value });
  const sig = $derived(logsSignature(range(), filters));
  let picked = $state.raw<PagePick>({ page: 1 });
  let pageSize = $state(20);
  const pageAfterReset = pageResetter();
  const page = $derived(pageAfterReset(sig, picked));
  const logs = createApiResource<MeLogs>(() => logsPath(range(), filters, page, pageSize));
  const options = keepLatest(() => logs.data?.filter_options);

  return {
    get selects() { return selects; },
    get text() { return text; },
    set text(v) { text = v; },
    get page() { return page; },
    get pageSize() { return pageSize; },
    logs,
    get options() { return options.value; },
    setSelect(name, value) { selects = { ...selects, [name]: value }; },
    setPage(p) { picked = { page: p }; },
    setPageSize(size) { pageSize = size; picked = { page: 1 }; },
  };
}
