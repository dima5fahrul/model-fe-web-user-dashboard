<script lang="ts">
  import type { MeModel } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";

  // Searchable list with checkboxes: pick any number of models. "Select all" applies to what the search shows.
  let { models, selected, onChange }: { models: MeModel[]; selected: string[]; onChange: (next: string[]) => void } = $props();
  let q = $state("");
  const searchId = $props.id();
  const needle = $derived(q.trim().toLowerCase());
  const shown = $derived(needle ? models.filter((m) => `${m.display_name} ${m.external_model_id}`.toLowerCase().includes(needle)) : models);
  const shownIds = $derived(shown.map((m) => m.external_model_id));
  const allShown = $derived(shownIds.length > 0 && shownIds.every((id) => selected.includes(id)));
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const toggleShown = () => onChange(allShown ? selected.filter((id) => !shownIds.includes(id)) : [...selected, ...shownIds.filter((id) => !selected.includes(id))]);
</script>

{#if models.length === 0}
  <p class="smart-help">{locale.ui("No models are available to you yet. Ask your workspace admin.")}</p>
{:else}
  <div class="model-pick">
    <input id={searchId} type="search" bind:value={q} placeholder={locale.ui("Search models")} aria-label={locale.ui("Search models")} />
    <div class="model-pick-bar">
      <span aria-live="polite">{locale.ui("{count} selected", { count: selected.length })}</span>
      <span class="model-pick-actions">
        <button type="button" class="model-pick-link" disabled={shown.length === 0} onclick={toggleShown}>{allShown ? locale.ui("Unselect shown") : locale.ui("Select all shown")}</button>
        <button type="button" class="model-pick-link" disabled={selected.length === 0} onclick={() => onChange([])}>{locale.ui("Clear")}</button>
      </span>
    </div>
    <ul class="model-pick-list" role="group" aria-label={locale.ui("Supported models")}>
      {#if shown.length === 0}<li class="model-pick-empty">{locale.ui("No models match your search.")}</li>{/if}
      {#each shown as m (m.id)}
        {@const on = selected.includes(m.external_model_id)}
        <li>
          <label class={`model-pick-row${on ? " is-on" : ""}`}>
            <input type="checkbox" checked={on} onchange={() => toggle(m.external_model_id)} />
            <span class="model-pick-name">{m.display_name}</span>
            <code class="model-pick-id">{m.external_model_id}</code>
          </label>
        </li>
      {/each}
    </ul>
  </div>
{/if}
