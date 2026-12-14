export const PAGE_SIZES = [10, 20, 50, 100] as const;

// Client-side paging for lists the API returns whole. The page is clamped when the list shrinks (e.g. a delete).
export function paginate<T>(items: readonly T[], page: number, pageSize: number): { pageItems: T[]; page: number; pageCount: number; total: number } {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  return { pageItems: items.slice((current - 1) * pageSize, current * pageSize), page: current, pageCount, total };
}

// A picked page counts only until the signature (filters, source...) changes; going back to an
// earlier signature does not bring it back (the prototype's sig/lastSig).
export interface PagePick { page: number }
export function pageResetter(): (sig: string, picked: PagePick) => number {
  let lastSig: string | null = null;
  let stale: PagePick | null = null;
  return (sig, picked) => {
    if (sig !== lastSig) { lastSig = sig; stale = picked; }
    return picked === stale ? 1 : picked.page;
  };
}
