// Pure helpers of the usage pages (P:pages/user/UsageBits.tsx, UsageTabs.tsx).
import type { MeUsage } from "../../../shared/domain/me";

export interface UsageFilters { key: string; model: string }
export interface FilterOptions { models: { id: string; name: string }[]; keys: { id: string; name: string; prefix: string }[] }
export interface Slice { id: string; label: string; value: number; color: string }
export type UsageTabId = "usage" | "provider" | "performance" | "logs";
export const USAGE_TABS: readonly UsageTabId[] = ["usage", "provider", "performance", "logs"];

export const filterQuery = (from: string, to: string, f: UsageFilters): string => {
  const p = new URLSearchParams({ from, to });
  if (f.key) p.set("key_id", f.key);
  if (f.model) p.set("model_id", f.model);
  return p.toString();
};

// The tab lives in the URL (?tab=provider) so it survives a reload; /me/logs opens on Logs.
export function usageTab(param: string | null, pathname: string): UsageTabId {
  if ((USAGE_TABS as readonly string[]).includes(param ?? "")) return param as UsageTabId;
  return pathname.endsWith("/logs") ? "logs" : "usage";
}

// Chart colors by identity. The slot comes from the model's place in the id-sorted list, never from its rank.
export const SLOTS = 8;
export function colorFor(ids: string[], id: string): string {
  const i = [...ids].sort().indexOf(id);
  return i >= 0 && i < SLOTS ? `var(--series-${i + 1})` : "var(--viz-other)";
}

// One slice per model; more than eight models fold into "Other".
export function modelSlices(models: MeUsage["by_model"], pick: (m: MeUsage["by_model"][number]) => number, otherLabel: string): Slice[] {
  const ranked = models.filter((m) => pick(m) > 0).sort((a, b) => pick(b) - pick(a));
  const shown = ranked.length > SLOTS ? ranked.slice(0, SLOTS - 1) : ranked;
  const ids = shown.map((m) => m.model_id);
  const out: Slice[] = shown.map((m) => ({ id: m.model_id, label: m.display_name, value: pick(m), color: colorFor(ids, m.model_id) }));
  const rest = ranked.slice(shown.length).reduce((a, m) => a + pick(m), 0);
  if (rest > 0) out.push({ id: "__other", label: otherLabel, value: rest, color: "var(--viz-other)" });
  return out;
}

export interface Formatters {
  n(v: number): string; compact(v: number): string; dec(v: number): string; rate(v: number): string;
  usd(v: number): string; pct(v: number): string; day(iso: string, withYear?: boolean): string;
}

// Counterpart of the prototype's useFmt(): every formatter built once per locale.
export function formatters(intlLocale: string): Formatters {
  const int = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 });
  const compact = new Intl.NumberFormat(intlLocale, { notation: "compact", maximumFractionDigits: 1 });
  const dec = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 });
  const usd2 = new Intl.NumberFormat(intlLocale, { style: "currency", currency: "USD" });
  const dayShort = new Intl.DateTimeFormat(intlLocale, { timeZone: "UTC", day: "numeric", month: "short" });
  const dayYear = new Intl.DateTimeFormat(intlLocale, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
  const rate2 = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 });
  const rate1 = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 });
  const usd4 = new Intl.NumberFormat(intlLocale, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return {
    n: (v) => int.format(v),
    compact: (v) => compact.format(v),
    dec: (v) => dec.format(v),
    rate: (v) => (v < 10 ? rate2 : rate1).format(v),
    usd: (v) => (v > 0 && v < 1 ? usd4.format(v) : usd2.format(v)),
    pct: (v) => `${dec.format(v)}%`,
    day: (iso, withYear = false) => (withYear ? dayYear : dayShort).format(new Date(`${iso}T00:00:00Z`)),
  };
}

export interface StackKey { id: string; label: string; color: string }
// Stacked daily bars, one segment per model (top seven by tokens, the rest folded into "Other").
export function stackedModel(days: string[], rows: NonNullable<MeUsage["daily_by_model"]>, otherLabel: string): { keys: StackKey[]; perDay: Map<string, number>[] } {
  const total = new Map<string, { label: string; v: number }>();
  for (const r of rows) { const c = total.get(r.model_id) ?? { label: r.display_name, v: 0 }; c.v += r.tokens_in + r.tokens_out; total.set(r.model_id, c); }
  const ranked = [...total.entries()].sort((a, b) => b[1].v - a[1].v);
  const shown = ranked.length > 8 ? ranked.slice(0, 7) : ranked;
  const ids = shown.map(([id]) => id);
  const keys = shown.map(([id, c]) => ({ id, label: c.label, color: colorFor(ids, id) }));
  if (ranked.length > shown.length) keys.push({ id: "__other", label: otherLabel, color: "var(--viz-other)" });
  const known = new Set(ids);
  const perDay = days.map((d) => {
    const seg = new Map<string, number>();
    for (const r of rows) if (r.date === d) { const k = known.has(r.model_id) ? r.model_id : "__other"; seg.set(k, (seg.get(k) ?? 0) + r.tokens_in + r.tokens_out); }
    return seg;
  });
  return { keys, perDay };
}
