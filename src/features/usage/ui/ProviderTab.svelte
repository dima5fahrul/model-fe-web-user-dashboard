<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { createProviders } from "../application/usageResources.svelte";
  import { msFmt } from "../domain/logs";
  import { colorFor, formatters } from "../domain/usage";
  import Donut from "./Donut.svelte";
  import Empty from "./Empty.svelte";
  import Panel from "./Panel.svelte";
  import Stat from "./Stat.svelte";
  import UnavailableNote from "./UnavailableNote.svelte";

  let { qs }: { qs: string | null } = $props();
  const f = $derived(formatters(locale.intlLocale));
  const res = createProviders(() => qs);
  const d = $derived(res.data);
  const ui = locale.ui;
</script>

<Async loading={res.loading && !d} error={res.error} onRetry={res.reload} skeleton="cards">
  {#if d}
    {#if !d.available}<UnavailableNote />{/if}
    <div class="overview-kpi-grid usage-kpis">
      <Stat label={ui("Primary Provider")} value={d.primary_provider ?? "-"} note={ui("Most requests in this period")} icon="network" tone="lime" />
      <Stat label={ui("Provider Count")} value={f.n(d.provider_count)} note={ui("Providers used")} icon="layers" tone="teal" />
      <Stat label={ui("Average Success Rate")} value={d.avg_success_rate == null ? "-" : f.pct(d.avg_success_rate)} note={ui("Across all requests")} icon="shieldCheck" tone="green" />
      <Stat label={ui("Fastest Response Provider")} value={d.fastest_provider?.name ?? "-"} note={d.fastest_provider ? ui("{value} average latency", { value: msFmt(d.fastest_provider.avg_latency_ms, f.dec) }) : ui("No latency data yet")} icon="activity" tone="amber" />
    </div>
    {#if d.providers.length === 0}<Panel title={ui("Provider Details")}><Empty /></Panel>{:else}
      <Panel title={ui("Requests by provider")}>
        <Donut slices={d.providers.map((p) => ({ id: p.provider_id, label: p.name, value: p.requests, color: colorFor(d.providers.map((x) => x.provider_id), p.provider_id) }))} format={f.n} centerLabel={ui("Total requests")} />
      </Panel>
      <div class="overview-panel usage-grid-1">
        <div class="overview-panel-heading"><h2>{ui("Provider Details")}</h2></div>
        <div class="admin-table-scroll">
          <table class="admin-table usage-table">
            <thead><tr>
              <th>{ui("Provider")}</th><th class="num">{ui("Requests")}</th><th class="num">{ui("Success rate")}</th><th class="num">{ui("Errors")}</th>
              <th class="num">{ui("Avg latency")}</th><th class="num">{ui("P95 latency")}</th><th class="num">{ui("Throughput")}</th>
              <th class="num">{ui("Input tokens")}</th><th class="num">{ui("Output tokens")}</th><th class="num">{ui("Cost")}</th><th>{ui("Models")}</th>
            </tr></thead>
            <tbody>
              {#each d.providers as p (p.provider_id)}
                <tr>
                  <td>{p.name}</td><td class="num">{f.n(p.requests)}</td><td class="num">{f.pct(p.success_rate)}</td><td class="num">{f.n(p.errors)}</td>
                  <td class="num">{msFmt(p.avg_latency_ms, f.dec)}</td><td class="num">{msFmt(p.p95_latency_ms, f.dec)}</td>
                  <td class="num">{p.avg_throughput_tps == null ? "-" : `${f.dec(p.avg_throughput_tps)} ${ui("tokens/s")}`}</td>
                  <td class="num">{f.n(p.tokens_in)}</td><td class="num">{f.n(p.tokens_out)}</td><td class="num">{f.usd(p.cost_usd)}</td>
                  <td class="usage-table-models" title={p.models.join(", ")}>{p.models.join(", ") || "-"}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/if}
  {/if}
</Async>
