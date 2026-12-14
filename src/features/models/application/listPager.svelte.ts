// Client-side paging of a whole list (P:usePagination): a new search (resetKey) or page size lands
// on page 1, and a page picked before is not remembered when the search changes back.
import { paginate, pageResetter, type PagePick } from "../../../shared/domain/pagination";

export interface ListPager<T> {
  readonly pageItems: T[];
  readonly page: number;
  readonly pageSize: number;
  readonly pageCount: number;
  readonly total: number;
  setPage(page: number): void;
  setPageSize(size: number): void;
}

export function createListPager<T>(items: () => readonly T[], resetKey: () => string, initialSize: number): ListPager<T> {
  let picked = $state.raw<PagePick>({ page: 1 });
  let pageSize = $state(initialSize);
  const pageAfterReset = pageResetter();
  const view = $derived(paginate(items(), pageAfterReset(`${pageSize}\u0000${resetKey()}`, picked), pageSize));
  return {
    get pageItems() { return view.pageItems; },
    get page() { return view.page; },
    get pageSize() { return pageSize; },
    get pageCount() { return view.pageCount; },
    get total() { return view.total; },
    setPage(p) { picked = { page: p }; },
    setPageSize(size) { pageSize = size; picked = { page: 1 }; },
  };
}
