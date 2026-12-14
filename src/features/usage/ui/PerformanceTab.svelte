<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { createPerformance } from "../application/usageResources.svelte";
  import { msFmt } from "../domain/logs";
  import { formatters } from "../domain/usage";
  import Empty from "./Empty.svelte";
  import MultiTrend from "./MultiTrend.svelte";
  import Panel from "./Panel.svelte";
  import Stat from "./Stat.svelte";
  import Trend from "./Trend.svelte";
  import UnavailableNote from "./UnavailableNote.svelte";

  let { qs }: { qs: string | null } = $props();
  const f = $derived(formatters(locale.intlLocale));
  const res = createPerformance(() => qs);
  const d = $derived(res.data);
  const ui = locale.ui;
  const tps = (v: number) => `${f.dec(v)} ${ui("tokens/s")}`;
  const ms = (v: number | null | undefined) => msFmt(v, f.dec);
  const hasDaily = $derived(!!d && d.daily.some((x) => x.avg_latency_ms != null || x.avg_throughput_tps != null));
</script>

<Async loading={res.loading && !d} error={res.error} onRetry={res.reload} skeleton="cards">
  {#if d}
    {#if !d.available}<UnavailableNote />{/if}
    <div class="overview-kpi-grid usage-kpis">
      <Stat label={ui("Average Latency")} value={ms(d.avg_latency_ms)} note={d.avg_ttft_ms == null ? undefined : ui("{value} to first token", { value: ms(d.avg_ttft_ms) })} icon="activity" tone="teal" />
      <Stat label={ui("Average Throughput")} value={d.avg_throughput_tps == null ? "-" : tps(d.avg_throughput_tps)} icon="cpu" tone="lime" />
      <Stat label={ui("Fastest / Slowest")} value={d.fastest && d.slowest ? `${ms(d.fastest.avg_latency_ms)} / ${ms(d.slowest.avg_latency_ms)}` : "-"} note={d.fastest && d.slowest ? `${d.fastest.display_name} / ${d.slowest.display_name}` : ui("No latency data yet")} icon="route" tone="green" />
      <Stat label={ui("Highest / Lowest Throughput")} value={d.highest_throughput && d.lowest_throughput ? `${f.dec(d.highest_throughput.tps)} / ${f.dec(d.lowest_throughput.tps)}` : "-"} note={d.highest_throughput && d.lowest_throughput ? `${d.highest_throughput.display_name} / ${d.lowest_throughput.display_name}` : ui("No throughput data yet")} icon="network" tone="amber" />
    </div>
    {#if !hasDaily && d.by_model.length === 0}<Panel title={ui("Latency over time")}><Empty text={ui("No performance data in this period.")} /></Panel>{:else}
      <div class="usage-grid-2 usage-perf-charts">
        <div class="overview-panel">
          <div class="overview-panel-heading"><h2>{ui("Latency over time")}</h2></div>
          <div class="viz">
            <MultiTrend name={ui("Latency over time")} dates={d.daily.map((x) => x.date)} format={ms}
              series={[{ id: "avg", label: ui("Average"), color: "var(--series-1)", values: d.daily.map((x) => x.avg_latency_ms) }, { id: "p95", label: ui("P95"), color: "var(--series-2)", values: d.daily.map((x) => x.p95_latency_ms) }]} />
          </div>
        </div>
        <div class="overview-panel">
          <div class="overview-panel-heading"><h2>{ui("Throughput over time")}</h2></div>
          <div class="viz">
            <Trend name={ui("Throughput over time")} kind="line" format={tps} points={d.daily.map((x) => ({ date: x.date, value: x.avg_throughput_tps ?? 0 }))} />
          </div>
        </div>
      </div>
      <div class="overview-panel usage-grid-1">
        <div class="overview-panel-heading"><h2>{ui("Performance by model")}</h2></div>
        <div class="admin-table-scroll">
          <table class="admin-table usage-table">
            <thead><tr>
              <th>{ui("Model")}</th><th class="num">{ui("Requests")}</th><th class="num">{ui("Avg latency")}</th><th class="num">{ui("P50 latency")}</th>
              <th class="num">{ui("P95 latency")}</th><th class="num">{ui("Time to first token")}</th><th class="num">{ui("Throughput")}</th>
            </tr></thead>
            <tbody>
              {#each d.by_model as m (m.model_id)}
                <tr>
                  <td>{m.display_name}</td><td class="num">{f.n(m.requests)}</td><td class="num">{ms(m.avg_latency_ms)}</td>
                  <td class="num">{ms(m.p50_latency_ms)}</td><td class="num">{ms(m.p95_latency_ms)}</td><td class="num">{ms(m.avg_ttft_ms)}</td>
                  <td class="num">{m.avg_throughput_tps == null ? "-" : tps(m.avg_throughput_tps)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/if}
  {/if}
</Async>
