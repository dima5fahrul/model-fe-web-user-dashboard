<script lang="ts">
  import type { MeModel, MeSmartTier } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Select from "../../../shared/ui/Select.svelte";
  import type { SetupState } from "../application/setupState.svelte";

  let { s, tiers, chatModels }: { s: SetupState; tiers: MeSmartTier[]; chatModels: MeModel[] } = $props();
  let open = $state<string | null>(null);
  const modelOptions = $derived([{ value: "", label: locale.ui("Choose a model") }, ...chatModels.map((m) => ({ value: m.id, label: m.display_name }))]);
</script>

<div class="smart-tier-rows">
  {#each tiers as t (t.id)}
    {@const cur = s.modelFor(t.id)}
    {@const editing = open === t.id || (s.setup === "custom" && !cur.id)}
    <div class="smart-tier-row">
      <span class="smart-tier">{locale.label(t.name)}</span>
      {#if editing}
        <Select aria-label={`${locale.label(t.name)}: ${locale.ui("Model")}`} value={cur.id} options={modelOptions} onValueChange={(v) => { s.changeTier(t.id, v); open = null; }} />
      {:else}
        <span class="smart-model">{cur.name || "-"}{#if cur.unavailable}<span class="smart-off"> {locale.ui("Not available to you")}</span>{/if}</span>
      {/if}
      {#if !(s.setup === "custom" && !cur.id)}<button type="button" class="admin-button admin-button-secondary smart-change" onclick={() => (open = open === t.id ? null : t.id)}>{open === t.id ? locale.ui("Done") : locale.ui("Change")}</button>{/if}
    </div>
  {/each}
</div>
