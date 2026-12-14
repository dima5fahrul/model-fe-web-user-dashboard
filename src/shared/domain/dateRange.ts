// All dates are UTC calendar days (YYYY-MM-DD), the same as the gateway's from/to filter.
export type RangePreset = "today" | "7" | "30" | "90" | "all" | "custom";
export interface DateRange { from: string; to: string }
type DataRange = { first: string; last: string } | null;

const DAY = 86_400_000;
export const isoDay = (d: Date): string => d.toISOString().slice(0, 10);
const parse = (s: string) => new Date(`${s}T00:00:00Z`);
export const shiftDay = (s: string, days: number): string => isoDay(new Date(parse(s).getTime() + days * DAY));
export const validRange = (r: DateRange): boolean => /^\d{4}-\d{2}-\d{2}$/.test(r.from) && /^\d{4}-\d{2}-\d{2}$/.test(r.to) && r.from <= r.to;

// Until the user picks one, the range is the span of their own data (first to last log day),
// capped to 90 days, so a page with history never opens on an empty window.
export function fallbackRange(dataRange: DataRange, today: string): { preset: RangePreset; range: DateRange } {
  if (!dataRange) return { preset: "30", range: { from: shiftDay(today, -29), to: today } };
  const capped = shiftDay(dataRange.last, -89);
  const from = dataRange.first > capped ? dataRange.first : capped;
  return { preset: from === dataRange.first ? "all" : "custom", range: { from, to: dataRange.last } };
}

export function presetRange(preset: Exclude<RangePreset, "custom">, today: string, dataRange: DataRange): DateRange {
  if (preset === "today") return { from: today, to: today };
  if (preset === "all") return dataRange ? { from: dataRange.first, to: dataRange.last } : { from: shiftDay(today, -89), to: today };
  return { from: shiftDay(today, -(Number(preset) - 1)), to: today };
}
