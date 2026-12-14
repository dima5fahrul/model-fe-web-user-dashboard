<script lang="ts">
  import type { MeUsage } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { colorFor, formatters, modelSlices } from "../domain/usage";
  import BarList from "./BarList.svelte";
  import Donut from "./Donut.svelte";
  import Trend from "./Trend.svelte";
  import "./usage.css";

  type Tab = "cost" | "trend" | "calls" | "ranking";
  // The model panel: cost split, daily trend, call split and ranking, one tab each.
  let { data }: { data: MeUsage } = $props();
  const f = $derived(formatters(locale.intlLocale));
  let tab = $state<Tab>("cost");
  let rankBy = $state<"requests" | "tokens">("requests");
  const tabs = $derived<{ id: Tab; label: string }[]>([
    { id: "cost", label: locale.ui("Consumption distribution") }, { id: "trend", label: locale.ui("Consumption trend") },
    { id: "calls", label: locale.ui("Call distribution") }, { id: "ranking", label: locale.ui("Call ranking") },
  ]);
  const models = $derived(data.by_model);
  const empty = $derived(data.totals.requests === 0);
  const tokens = (m: MeUsage["by_model"][number]) => m.tokens_in + m.tokens_out;
  const ranking = $derived([...models].sort((a, b) => (rankBy === "requests" ? b.requests - a.requests : tokens(b) - tokens(a))).map((m) => ({
    id: m.model_id, label: m.display_name, value: rankBy === "requests" ? m.requests : tokens(m),
    note: locale.ui("{requests} requests, {tokens} tokens, {cost}", { requests: f.n(m.requests), tokens: f.compact(tokens(m)), cost: f.usd(m.cost_usd) }),
    color: colorFor(models.map((x) => x.model_id), m.model_id),
  })));
</script>

<div class="overview-panel usage-analytics">
  <div class="overview-panel-heading usage-analytics-head">
    <h2>{locale.ui("Model analytics")}</h2>
    <div class="user-tabs" role="tablist" aria-label={locale.ui("Model analytics")}>
      {#each tabs as t (t.id)}<button type="button" role="tab" aria-selected={tab === t.id} class={tab === t.id ? "active" : ""} onclick={() => (tab = t.id)}>{t.label}</button>{/each}
    </div>
  </div>
  {#if empty}<p class="user-note">{locale.ui("No activity in this period.")}</p>{:else}
    <div class="viz" role="tabpanel">
      {#if tab === "cost"}<Donut slices={modelSlices(models, (m) => m.cost_usd, locale.ui("Other"))} format={f.usd} centerLabel={locale.ui("Total cost")} />{/if}
      {#if tab === "calls"}<Donut slices={modelSlices(models, (m) => m.requests, locale.ui("Other"))} format={f.n} centerLabel={locale.ui("Total requests")} />{/if}
      {#if tab === "trend"}
        <div class="usage-trend-pair">
          <h3>{locale.ui("Cost per day")}</h3>
          <Trend points={data.daily.map((d) => ({ date: d.date, value: d.cost_usd }))} kind="line" format={f.usd} name={locale.ui("Cost per day")} />
          <h3>{locale.ui("Requests per day")}</h3>
          <Trend points={data.daily.map((d) => ({ date: d.date, value: d.requests }))} kind="bar" format={f.n} name={locale.ui("Requests per day")} />
        </div>
      {/if}
      {#if tab === "ranking"}
        <div class="user-tabs usage-rank-toggle" role="group" aria-label={locale.ui("Rank by")}>
          {#each ["requests", "tokens"] as const as k (k)}<button type="button" class={rankBy === k ? "active" : ""} aria-pressed={rankBy === k} onclick={() => (rankBy = k)}>{k === "requests" ? locale.ui("Requests") : locale.ui("Tokens")}</button>{/each}
        </div>
        <BarList rows={ranking} format={(v) => (rankBy === "requests" ? f.n(v) : f.compact(v))} />
      {/if}
    </div>
  {/if}
</div>
