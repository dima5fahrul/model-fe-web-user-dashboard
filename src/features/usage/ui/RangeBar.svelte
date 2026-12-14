<script lang="ts">
  import { validRange, type DateRange, type RangePreset } from "../../../shared/domain/dateRange";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { keepLatest } from "../application/keepLatest.svelte";
  import DateField from "./DateField.svelte";
  import "./usage.css";

  let { range, preset, onPreset, onCustom }: { range: DateRange | null; preset: RangePreset; onPreset: (p: RangePreset) => void; onCustom: (r: DateRange) => void } = $props();

  const presets = $derived<{ id: RangePreset; label: string }[]>([
    { id: "today", label: locale.ui("Today") }, { id: "7", label: locale.ui("7 days") }, { id: "30", label: locale.ui("30 days") },
    { id: "90", label: locale.ui("90 days") }, { id: "all", label: locale.ui("All data") },
  ]);
  // The inputs show the edited dates; a new range from outside replaces them, a null range keeps them.
  const shown = keepLatest(() => range);
  let edited = $state<{ source: DateRange | null; value: DateRange } | null>(null);
  const draft = $derived(edited && edited.source === shown.value ? edited.value : (shown.value ?? { from: "", to: "" }));
  const bad = $derived(draft.from !== "" && draft.to !== "" && !validRange(draft));
  const set = (next: DateRange) => { edited = { source: shown.value, value: next }; if (validRange(next)) onCustom(next); };
</script>

<div class="usage-range">
  <div class="overview-period" role="group" aria-label={locale.ui("Period")}>
    {#each presets as p (p.id)}
      <button type="button" class={preset === p.id ? "active" : ""} aria-pressed={preset === p.id} onclick={() => onPreset(p.id)}>{p.label}</button>
    {/each}
  </div>
  <div class="usage-dates">
    <DateField label={locale.ui("From")} value={draft.from} max={draft.to || undefined} invalid={bad || undefined} onChange={(from) => set({ ...draft, from })} />
    <DateField label={locale.ui("To")} value={draft.to} min={draft.from || undefined} invalid={bad || undefined} onChange={(to) => set({ ...draft, to })} />
  </div>
  {#if bad}<p class="usage-range-error" role="alert">{locale.ui("The start date must be on or before the end date.")}</p>{/if}
</div>
