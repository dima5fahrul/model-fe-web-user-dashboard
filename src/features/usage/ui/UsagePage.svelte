<script lang="ts">
  import type { Snippet } from "svelte";
  import type { RouteSnapshot } from "sv-router";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { searchParam } from "../../../shared/routing/searchParam.svelte";
  import { createUsageRange } from "../application/usageRange.svelte";
  import { createFilterOptions } from "../application/usageResources.svelte";
  import { filterQuery, USAGE_TABS, usageTab, type UsageFilters, type UsageTabId } from "../domain/usage";
  // The prototype's entry bundle carries admin.css (LoginPage is imported eagerly there) ahead of the
  // page CSS; the portal loads the login page lazily, so the page brings it, first.
  import "../../../shared/ui/styles/admin.css";
  import RangeBar from "./RangeBar.svelte";
  import FilterBar from "./FilterBar.svelte";
  import UsageTab from "./UsageTab.svelte";
  import "../../../shared/ui/styles/HomePage.css";
  import "../../../shared/ui/styles/user.css";

  let { route, children }: { route: RouteSnapshot; children?: Snippet } = $props();
  const r = createUsageRange();
  const tabParam = searchParam("tab");
  const tab = $derived(usageTab(tabParam.value, route.pathname));
  let filters = $state<UsageFilters>({ key: "", model: "" });
  const options = createFilterOptions();
  const qs = $derived(r.range ? filterQuery(r.range.from, r.range.to, filters) : null);
  const labels = $derived<Record<UsageTabId, string>>({ usage: locale.ui("Usage"), provider: locale.ui("Provider"), performance: locale.ui("Performance"), logs: locale.ui("Logs") });
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui("Usage & Logs")}</span>
      <h1>{locale.ui("My Usage and Logs")}</h1>
      <p>{locale.ui("Spending, tokens and every request you sent through the gateway.")}</p>
    </div>
  </header>
  <RangeBar range={r.range} preset={r.preset} onPreset={r.setPreset} onCustom={r.setCustom} />
  {#if tab !== "logs"}<FilterBar value={filters} onChange={(v) => (filters = v)} options={options.value} />{/if}
  <div class="usage-tabs" role="tablist">
    {#each USAGE_TABS as id (id)}
      <button type="button" role="tab" aria-selected={tab === id} onclick={() => tabParam.set(id)}>{labels[id]}</button>
    {/each}
  </div>
  {#if tab === "usage"}<UsageTab {qs} />{/if}
</section>
{@render children?.()}
