<script lang="ts">
  import type { DateRange } from "../../../shared/domain/dateRange";
  import type { MeLogItem } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";
  import Pagination from "../../../shared/ui/Pagination.svelte";
  import Select from "../../../shared/ui/Select.svelte";
  import SkeletonPage from "../../../shared/ui/SkeletonPage.svelte";
  import { createLogsQuery } from "../application/logsQuery.svelte";
  import { msFmt } from "../domain/logs";
  import { formatters } from "../domain/usage";
  import LogDetail from "./LogDetail.svelte";
  import StatusBadge from "./StatusBadge.svelte";
  import UnavailableNote from "./UnavailableNote.svelte";

  let { range }: { range: DateRange | null } = $props();
  const f = $derived(formatters(locale.intlLocale));
  const ui = locale.ui;
  const lq = createLogsQuery(() => range);
  let open = $state<MeLogItem | null>(null);
  const data = $derived(lq.logs.data);
  const total = $derived(data?.total ?? 0);
  const time = (iso: string) => new Date(iso).toLocaleString(locale.intlLocale, { dateStyle: "medium", timeStyle: "medium" });
  const modelOptions = $derived([{ value: "", label: ui("All models") }, ...(lq.options?.models ?? []).map((m) => ({ value: m.id, label: m.name }))]);
  const tierOptions = $derived([{ value: "", label: ui("All tiers") }, ...(lq.options?.tiers ?? []).map((t) => ({ value: t, label: locale.label(t) }))]);
  const statusOptions = $derived([{ value: "", label: ui("All") }, { value: "success", label: ui("Success") }, { value: "error", label: ui("Failed") }]);
  const keyOptions = $derived([{ value: "", label: ui("All keys") }, ...(lq.options?.keys ?? []).map((k) => ({ value: k.id, label: `${k.name} (${k.prefix})` }))]);
</script>

<div>
  <div class="logs-filters">
    <Select label={ui("Model")} value={lq.selects.model} onValueChange={(v) => lq.setSelect("model", v)} options={modelOptions} />
    <Select label={ui("Tier")} value={lq.selects.tier} onValueChange={(v) => lq.setSelect("tier", v)} options={tierOptions} />
    <Select label={ui("Status")} value={lq.selects.status} onValueChange={(v) => lq.setSelect("status", v)} options={statusOptions} />
    <Select label={ui("API key")} value={lq.selects.key} onValueChange={(v) => lq.setSelect("key", v)} options={keyOptions} />
    <label class="admin-field"><span>{ui("Search prompts")}</span>
      <input type="search" bind:value={lq.text} placeholder={ui("Words from the prompt")} />
    </label>
  </div>

  {#if lq.logs.error}<div class="admin-error" role="alert">{lq.logs.error} <button type="button" class="admin-button admin-button-secondary" onclick={lq.logs.reload}>{ui("Try again")}</button></div>{/if}
  {#if !data && !lq.logs.error}<SkeletonPage kind="table" />{/if}
  {#if data && !data.available}<UnavailableNote />{/if}
  {#if data?.available && data.items.length === 0}<div class="overview-panel user-empty"><p>{ui("No requests match these filters in this period. Widen the date range or clear a filter.")}</p></div>{/if}
  {#if data?.available && data.items.length > 0}
    <div class={`logs-table-wrap${lq.logs.loading ? " busy" : ""}`} aria-busy={lq.logs.loading}>
      <div class="admin-table-scroll">
        <table class="admin-table logs-table">
          <thead><tr>
            <th>{ui("Time")}</th><th>{ui("API key")}</th><th>{ui("Model")}</th><th>{ui("Prompt")}</th>
            <th class="num">{ui("Input tokens")}</th><th class="num">{ui("Output tokens")}</th><th class="num">{ui("Cache read")}</th>
            <th class="num">{ui("Cost")}</th><th>{ui("Stream")}</th><th>{ui("Protocol")}</th>
            <th class="num">{ui("Latency")}</th><th class="num">{ui("Throughput")}</th><th>{ui("Finish reason")}</th><th>{ui("Status")}</th><th>{ui("Action")}</th>
          </tr></thead>
          <tbody>
            {#each data.items as r (r.id)}
              <tr>
                <td>{time(r.created_at)}</td>
                <td>{r.key_name ?? "-"}{#if r.key_prefix}<span class="logs-muted">{r.key_prefix}</span>{/if}</td>
                <td>
                  <div class="logs-model">{r.model_name}{#if r.tier}<span class="logs-tier">{locale.label(r.tier)}</span>{/if}</div>
                  {#if r.routing_mode === "smart"}<span class="logs-muted">{ui("auto")}</span>{/if}
                </td>
                <td><span class="logs-prompt" title={r.prompt_preview}>{r.prompt_preview.slice(0, 100)}</span></td>
                <td class="num">{f.n(r.tokens_in)}</td><td class="num">{f.n(r.tokens_out)}</td><td class="num">{f.n(r.tokens_cache_read)}</td>
                <td class="num">{f.usd(r.cost_usd)}</td>
                <td>{r.stream ? ui("Yes") : ui("No")}</td><td>{r.protocol}</td>
                <td class="num">{msFmt(r.latency_ms, f.dec)}</td>
                <td class="num">{r.throughput_tps == null ? "-" : `${f.dec(r.throughput_tps)} /s`}</td>
                <td>{r.finish_reason ?? "-"}</td>
                <td><StatusBadge status={r.status} /></td>
                <td><button type="button" class="admin-button admin-button-secondary admin-button-small" onclick={() => (open = r)}>{ui("Detail")}</button></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <Pagination page={lq.page} pageSize={lq.pageSize} pageCount={Math.max(1, Math.ceil(total / lq.pageSize))} {total} onPage={lq.setPage} onPageSize={lq.setPageSize} />
    </div>
  {/if}
  <Modal open={open !== null} title={ui("Request detail")} onClose={() => (open = null)}>
    {#if open}{#key open.id}<LogDetail id={open.id} />{/key}{/if}
  </Modal>
</div>
