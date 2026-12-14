<script lang="ts">
  import { createUsage } from "../application/usageResources.svelte";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { formatters } from "../domain/usage";
  import Empty from "./Empty.svelte";
  import ModelAnalytics from "./ModelAnalytics.svelte";
  import Panel from "./Panel.svelte";
  import StackedBars from "./StackedBars.svelte";
  import Stat from "./Stat.svelte";
  import TierPanel from "./TierPanel.svelte";
  import UnavailableNote from "./UnavailableNote.svelte";
  import UsageKpis from "./UsageKpis.svelte";

  // qs: the from/to/key/model query, null until the range is known.
  let { qs }: { qs: string | null } = $props();
  const f = $derived(formatters(locale.intlLocale));
  const usage = createUsage(() => qs);
  const d = $derived(usage.data);
</script>

<Async loading={usage.loading && !d} error={usage.error} onRetry={usage.reload} skeleton="page">
  {#if d}
    {#if !d.available}<UnavailableNote />{/if}
    <div class="overview-kpi-grid usage-kpis">
      <Stat label={locale.ui("Total Token Usage")} value={f.compact(d.totals.tokens_in + d.totals.tokens_out)} note={f.n(d.totals.tokens_in + d.totals.tokens_out)} icon="network" tone="lime" />
      <Stat label={locale.ui("Input Token Usage")} value={f.compact(d.totals.tokens_in)} note={locale.ui("{count} cache read tokens", { count: f.compact(d.totals.tokens_cache_read) })} icon="cpu" tone="teal" />
      <Stat label={locale.ui("Output Token Usage")} value={f.compact(d.totals.tokens_out)} note={f.n(d.totals.tokens_out)} icon="layers" tone="green" />
      <Stat label={locale.ui("Total API Requests")} value={f.n(d.totals.requests)} note={locale.ui("{count} failed", { count: f.n(d.totals.errors) })} icon="activity" tone="amber" />
    </div>
    <UsageKpis data={d} only={["cost", "success", "rpm", "tpm"]} />
    <Panel title={locale.ui("Usage by Model")}>
      {#if d.totals.requests === 0}<Empty />
      {:else if d.daily_by_model === undefined || d.daily_by_model.length === 0}<Empty text={locale.ui("A per-model daily breakdown is not available for this period.")} />
      {:else}<StackedBars days={d.daily.map((x) => x.date)} rows={d.daily_by_model} name={locale.ui("Usage by Model")} />{/if}
    </Panel>
    <div class="usage-grid-2">
      <ModelAnalytics data={d} />
      <TierPanel data={d} />
    </div>
  {/if}
</Async>
