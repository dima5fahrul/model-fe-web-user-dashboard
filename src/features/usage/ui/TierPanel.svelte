<script lang="ts">
  import type { MeUsage } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { formatters, SLOTS, type Slice } from "../domain/usage";
  import Donut from "./Donut.svelte";
  import "./usage.css";

  type Tab = "requests" | "tokens" | "cost";
  // Smart Routing panel: same layout as ModelAnalytics (title, tabs, donut with legend), split by tier.
  // Only drawn when the range has smart traffic.
  let { data }: { data: MeUsage } = $props();
  const f = $derived(formatters(locale.intlLocale));
  let tab = $state<Tab>("requests");
  const tabs = $derived<{ id: Tab; label: string }[]>([
    { id: "requests", label: locale.ui("Call distribution") }, { id: "tokens", label: locale.ui("Token distribution") }, { id: "cost", label: locale.ui("Consumption distribution") },
  ]);
  const slicesFor = (pick: (t: MeUsage["by_tier"][number]) => number): Slice[] =>
    data.by_tier.map((t, i) => ({ id: t.tier, label: locale.label(t.tier), value: pick(t), color: `var(--series-${(i % SLOTS) + 1})` }));
</script>

{#if data.by_tier.length > 0}
  <div class="overview-panel usage-analytics usage-tiers">
    <div class="overview-panel-heading usage-analytics-head">
      <h2>{locale.ui("Smart Routing")}</h2>
      <div class="user-tabs" role="tablist" aria-label={locale.ui("Smart Routing")}>
        {#each tabs as t (t.id)}<button type="button" role="tab" aria-selected={tab === t.id} class={tab === t.id ? "active" : ""} onclick={() => (tab = t.id)}>{t.label}</button>{/each}
      </div>
    </div>
    <div class="viz" role="tabpanel">
      {#if tab === "requests"}<Donut slices={slicesFor((t) => t.requests)} format={f.n} centerLabel={locale.ui("Total requests")} />{/if}
      {#if tab === "tokens"}<Donut slices={slicesFor((t) => t.tokens)} format={f.compact} centerLabel={locale.ui("Total tokens")} />{/if}
      {#if tab === "cost"}<Donut slices={slicesFor((t) => t.cost_usd)} format={f.usd} centerLabel={locale.ui("Total cost")} />{/if}
    </div>
  </div>
{/if}
