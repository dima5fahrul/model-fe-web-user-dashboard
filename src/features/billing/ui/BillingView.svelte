<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import type { MeBalanceTx } from "../../../shared/domain/me";
  import Async from "../../../shared/ui/Async.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import type { IconName } from "../../../shared/ui/icons";
  import { createTransactions, openTxInvoice, type BillingSource } from "../application/billing.svelte";
  import { createTxPager } from "../application/txPager.svelte";
  import { kindLabel, methodLabel, pageCount, TX_PAGE_SIZE, usdFormatter, type TopupOptions } from "../domain/topup";
  import TopUpPanel from "./TopUpPanel.svelte";
  import "./billing.css";

  // The billing screen shared by individual accounts and companies: balance, adding credit, and the
  // transaction history with invoices. Only the data source and the offered amounts differ.
  let { balance, totalTopup, totalSpent, balanceLabel, topup, source, onChanged }: {
    balance: number; totalTopup: number; totalSpent: number; balanceLabel: string;
    topup: TopupOptions; source: BillingSource; onChanged: () => void;
  } = $props();

  const usd = $derived(usdFormatter(locale.intlLocale));
  const pager = createTxPager(() => source.txPath(1, TX_PAGE_SIZE));
  const txs = createTransactions(() => source.txPath(pager.page, TX_PAGE_SIZE));
  const pages = $derived(pageCount(txs.data?.total ?? 0));
  let invoiceBusy = $state<string | null>(null);
  let invoiceError = $state<string | null>(null);

  async function invoice(t: MeBalanceTx, download: boolean): Promise<void> {
    invoiceError = null;
    invoiceBusy = `${t.id}:${download ? "d" : "v"}`;
    const res = await openTxInvoice(source, t.id, download);
    if (!res.ok) invoiceError = res.error;
    invoiceBusy = null;
  }

  async function afterTopup(): Promise<void> {
    pager.reset();
    onChanged();
    await txs.reload();
  }

  const stats = $derived<{ id: string; label: string; value: number; icon: IconName; tone: string }[]>([
    { id: "balance", label: balanceLabel, value: balance, icon: "fileText", tone: "green" },
    { id: "topup", label: locale.ui("Total top-up"), value: totalTopup, icon: "layers", tone: "lime" },
    { id: "spent", label: locale.ui("Total spent"), value: totalSpent, icon: "activity", tone: "amber" },
  ]);
</script>

<div class="billing">
  <div class="overview-kpi-grid billing-stats">
    {#each stats as s (s.id)}
      <article class="overview-kpi-card tone-{s.tone}">
        <div class="overview-kpi-top"><span class="overview-kpi-label">{s.label}</span><span class="overview-kpi-icon"><Icon name={s.icon} size={17} /></span></div>
        <div class="overview-kpi-value">{usd(s.value)}</div>
      </article>
    {/each}
  </div>
  <TopUpPanel {topup} {source} {balance} onDone={afterTopup} />

  <div class="overview-panel billing-panel">
    <header><h2>{locale.ui("Transactions")}</h2></header>
    {#if invoiceError}<div class="admin-error" role="alert">{invoiceError}</div>{/if}
    <Async loading={txs.loading && !txs.data} error={txs.error} onRetry={txs.reload} skeleton="table" empty={(txs.data?.items.length ?? 0) === 0} emptyText={locale.ui("No transactions yet.")}>
      <div class="admin-table-scroll">
        <table class="admin-table">
          <thead>
            <tr>
              <th>{locale.ui("Date")}</th><th>{locale.ui("Type")}</th><th>{locale.ui("Amount")}</th><th>{locale.ui("Balance after")}</th><th>{locale.ui("Method")}</th><th>{locale.ui("Reference")}</th><th>{locale.ui("Invoice")}</th>
            </tr>
          </thead>
          <tbody>
            {#each txs.data?.items ?? [] as t (t.id)}
              <tr>
                <td>{new Date(t.created_at).toLocaleString(locale.intlLocale)}</td>
                <td>{locale.ui(kindLabel(t.kind))}</td>
                <td class={t.amount_usd >= 0 ? "bill-plus" : "bill-minus"}>{t.amount_usd >= 0 ? "+" : "-"}{usd(Math.abs(t.amount_usd), 2)}</td>
                <td>{usd(t.balance_after_usd)}</td>
                <td>{locale.ui(methodLabel(t.method))}</td>
                <td>{t.reference || t.note || "-"}</td>
                <td>
                  {#if t.kind === "topup" && t.invoice_no}
                    <div class="bill-invoice">
                      <span class="user-muted">{t.invoice_no}</span>
                      <button type="button" class="bill-icon-button" disabled={invoiceBusy === `${t.id}:v`} title={locale.ui("View invoice")} aria-label={`${locale.ui("View invoice")} ${t.invoice_no}`} onclick={() => invoice(t, false)}><Icon name="eye" size={16} /></button>
                      <button type="button" class="bill-icon-button" disabled={invoiceBusy === `${t.id}:d`} title={locale.ui("Download invoice")} aria-label={`${locale.ui("Download invoice")} ${t.invoice_no}`} onclick={() => invoice(t, true)}><Icon name="download" size={16} /></button>
                    </div>
                  {:else}-{/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      {#if pages > 1}
        <div class="admin-modal-actions">
          <button type="button" class="admin-button admin-button-secondary" disabled={pager.page <= 1} onclick={() => pager.setPage(pager.page - 1)}>{locale.ui("Previous page")}</button>
          <span class="user-muted">{locale.ui("Page {n}", { n: pager.page })} / {pages}</span>
          <button type="button" class="admin-button admin-button-secondary" disabled={pager.page >= pages} onclick={() => pager.setPage(pager.page + 1)}>{locale.ui("Next")}</button>
        </div>
      {/if}
    </Async>
  </div>
</div>
