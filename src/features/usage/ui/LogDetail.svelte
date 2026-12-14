<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { createLogDetail } from "../application/usageResources.svelte";
  import { msFmt } from "../domain/logs";
  import { formatters } from "../domain/usage";
  import CopyButton from "./CopyButton.svelte";

  let { id }: { id: string } = $props();
  const f = $derived(formatters(locale.intlLocale));
  const d = createLogDetail(() => id);
  const x = $derived(d.data);
  const ui = locale.ui;
  const facts = $derived<[string, string][]>(x ? [
    [ui("Time"), new Date(x.created_at).toLocaleString(locale.intlLocale, { dateStyle: "medium", timeStyle: "medium" })],
    [ui("API key"), x.key_name ? `${x.key_name} (${x.key_prefix ?? ""})` : "-"],
    [ui("Model"), x.model_name],
    [ui("Requested model"), x.requested_model === "auto" ? ui("auto") : x.requested_model],
    [ui("Tier"), x.tier ? locale.label(x.tier) : "-"],
    [ui("Input tokens"), f.n(x.tokens_in)], [ui("Output tokens"), f.n(x.tokens_out)], [ui("Cache read"), f.n(x.tokens_cache_read)],
    [ui("Cost"), f.usd(x.cost_usd)], [ui("Stream"), x.stream ? ui("Yes") : ui("No")], [ui("Protocol"), x.protocol],
    [ui("Latency"), msFmt(x.latency_ms, f.dec)], [ui("Time to first token"), msFmt(x.ttft_ms, f.dec)],
    [ui("Throughput"), x.throughput_tps == null ? "-" : `${f.dec(x.throughput_tps)} ${ui("tokens/s")}`],
    [ui("Finish reason"), x.finish_reason ?? "-"], [ui("Status"), locale.label(x.status)],
    ...(x.error_code ? [[ui("Error code"), x.error_code] as [string, string]] : []),
  ] : []);
  const blocks = $derived(x ? [[ui("Prompt"), x.prompt], [ui("Response"), x.response]] : []);
</script>

<div class="logs-detail">
  <Async loading={d.loading} error={d.error} onRetry={d.reload} skeleton="chart">
    {#if x}
      <dl class="logs-meta">{#each facts as [k, v] (k)}<div><dt>{k}</dt><dd>{v}</dd></div>{/each}</dl>
      {#each blocks as [title, text] (title)}
        <div class="logs-block">
          <div class="logs-block-head"><h3>{title}</h3>{#if text}<CopyButton {text} />{/if}</div>
          <pre class="logs-pre">{text || ui("Not stored for this request.")}</pre>
        </div>
      {/each}
    {/if}
  </Async>
</div>
