// Runes counterpart of the prototype's useUsageRange(): the chosen range of the usage pages.
import { createApiResource } from "../../../shared/application/resource.svelte";
import { fallbackRange, isoDay, presetRange, type DateRange, type RangePreset } from "../../../shared/domain/dateRange";
import type { MeUsage } from "../../../shared/domain/me";
import { USAGE_BOOT_PATH } from "../data/usageRepository";

export interface UsageRange {
  readonly range: DateRange | null;
  readonly preset: RangePreset;
  readonly dataRange: { first: string; last: string } | null;
  readonly bootError: string | null;
  setPreset(p: RangePreset): void;
  setCustom(r: DateRange): void;
}

export function createUsageRange(): UsageRange {
  const boot = createApiResource<MeUsage>(() => USAGE_BOOT_PATH);
  const dataRange = $derived(boot.data?.data_range ?? null);
  let picked = $state<{ preset: RangePreset; range: DateRange } | null>(null);
  const fallback = $derived(boot.loading && !boot.data ? null : fallbackRange(dataRange, isoDay(new Date())));
  // The "all" preset follows the data once it is known (the boot request may land after a click).
  const current = $derived(
    picked?.preset === "all" && dataRange ? { preset: "all" as const, range: { from: dataRange.first, to: dataRange.last } } : (picked ?? fallback),
  );

  return {
    get range() { return current?.range ?? null; },
    get preset() { return current?.preset ?? "30"; },
    get dataRange() { return dataRange; },
    get bootError() { return boot.error; },
    setPreset(preset) {
      if (preset === "custom") return;
      picked = { preset, range: presetRange(preset, isoDay(new Date()), dataRange) };
    },
    setCustom(range) { picked = { preset: "custom", range }; },
  };
}
