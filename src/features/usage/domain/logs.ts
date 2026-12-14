// Pure helpers of the logs tab and the provider/performance tables (P:pages/user/UserLogsTab.tsx, UsageTabs.tsx).
import type { DateRange } from "../../../shared/domain/dateRange";

export interface LogFilters { model: string; tier: string; status: string; key: string; q: string }

export const LOGS_PATH = "/api/v1/me/logs";

export function logsPath(range: DateRange | null, f: LogFilters, page: number, pageSize: number): string | null {
  if (!range) return null;
  const p = new URLSearchParams({ from: range.from, to: range.to, page: String(page), page_size: String(pageSize) });
  for (const [k, v] of Object.entries({ model_id: f.model, tier: f.tier, status: f.status, key_id: f.key, q: f.q })) if (v) p.set(k, v);
  return `${LOGS_PATH}?${p}`;
}

// Any filter change starts again from the first page (the prototype's sig/lastSig): a picked page counts
// only until the signature changes, and going back to an earlier signature does not bring it back.
export const logsSignature = (range: DateRange | null, f: LogFilters): string => `${range?.from}|${range?.to}|${f.model}|${f.tier}|${f.status}|${f.key}|${f.q}`;
export interface PagePick { page: number }
export function pageResetter(): (sig: string, picked: PagePick) => number {
  let lastSig: string | null = null;
  let stale: PagePick | null = null;
  return (sig, picked) => {
    if (sig !== lastSig) { lastSig = sig; stale = picked; }
    return picked === stale ? 1 : picked.page;
  };
}

// Durations: "-" when unknown, milliseconds under a second, seconds above.
export const msFmt = (v: number | null | undefined, dec: (n: number) => string): string => (v == null ? "-" : v < 1000 ? `${Math.round(v)} ms` : `${dec(v / 1000)} s`);
