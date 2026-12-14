<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Select from "../../../shared/ui/Select.svelte";
  import type { FilterOptions, UsageFilters } from "../domain/usage";

  // API key and model selects shared by Usage, Provider and Performance.
  let { value, onChange, options }: { value: UsageFilters; onChange: (v: UsageFilters) => void; options: FilterOptions | null } = $props();
  const keyOptions = $derived([{ value: "", label: locale.ui("All API keys") }, ...(options?.keys ?? []).map((k) => ({ value: k.id, label: `${k.name} (${k.prefix})` }))]);
  const modelOptions = $derived([{ value: "", label: locale.ui("All models") }, ...(options?.models ?? []).map((m) => ({ value: m.id, label: m.name }))]);
</script>

<div class="usage-filters">
  <Select label={locale.ui("API key")} value={value.key} onValueChange={(key) => onChange({ ...value, key })} options={keyOptions} />
  <Select label={locale.ui("Model")} value={value.model} onValueChange={(model) => onChange({ ...value, model })} options={modelOptions} />
</div>
