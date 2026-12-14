// Page of the transaction list. A new source (resetKey) or reset() (after a top-up) lands on
// page 1, and a page picked for an earlier source is not remembered.
import { pageResetter, type PagePick } from "../../../shared/domain/pagination";

export interface TxPager {
  readonly page: number;
  setPage(page: number): void;
  reset(): void;
}

export function createTxPager(resetKey: () => string): TxPager {
  let picked = $state.raw<PagePick>({ page: 1 });
  const pageAfterReset = pageResetter();
  const page = $derived(pageAfterReset(resetKey(), picked));
  return {
    get page() { return page; },
    setPage(p) { picked = { page: p }; },
    reset() { picked = { page: 1 }; },
  };
}
