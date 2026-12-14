<script lang="ts">
  import { formatLimit, PERIOD_LABEL } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import Pagination from "../../../shared/ui/Pagination.svelte";
  import { createListPager } from "../../../shared/application/listPager.svelte";
  import { createModels } from "../application/models.svelte";
  import { filterModels } from "../domain/models";
  import CopyId from "./CopyId.svelte";

  const models = createModels();
  let q = $state("");
  const usd = $derived(new Intl.NumberFormat(locale.intlLocale, { style: "currency", currency: "USD", maximumFractionDigits: 4 }));
  const price = (v: number | null) => (v == null ? "-" : usd.format(v));
  const list = $derived(filterModels(models.data ?? [], q));
  const pg = createListPager(() => list, () => q, 12);
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui("Overview")}</span>
      <h1>{locale.ui("Models & pricing")}</h1>
      <p>{locale.ui("Find the right balance of capability and cost.")}</p>
    </div>
  </header>
  <p class="user-note">{locale.ui("Prices come from the model catalog. A dash means the provider reports no price. Limits are set by your workspace admin.")}</p>

  <div class="user-toolbar">
    <input type="search" bind:value={q} placeholder={locale.ui("Search models")} aria-label={locale.ui("Search models")} />
  </div>

  <Async loading={models.loading} error={models.error} onRetry={models.reload} skeleton="table" empty={(models.data?.length ?? 0) === 0} emptyText={locale.ui("No models are available to you yet. Ask your workspace admin.")}>
    <div class="user-model-grid">
      {#each pg.pageItems as m (m.id)}
        <article class="user-model-card">
          <div class="user-model-head">
            <strong>{m.display_name}</strong>
            <span class="admin-badge admin-badge-active">{locale.ui("Granted")}</span>
          </div>
          <CopyId id={m.external_model_id} />
          <dl class="user-facts">
            <div><dt>{locale.ui("Context window")}</dt><dd>{m.context_window == null ? "-" : m.context_window.toLocaleString(locale.intlLocale)}</dd></div>
            <div><dt>{locale.ui("Price/M Tokens")}</dt><dd>{m.input_price_per_1m_tokens == null && m.output_price_per_1m_tokens == null ? locale.ui("Not available") : `${price(m.input_price_per_1m_tokens)} / ${price(m.output_price_per_1m_tokens)}`}</dd></div>
            <div>
              <dt>{locale.ui("Limit")}</dt>
              <dd>{m.budgets.length === 0 ? locale.ui("No limit") : m.budgets.map((b) => `${formatLimit(b, locale.intlLocale)} ${locale.ui(PERIOD_LABEL[b.period]).toLowerCase()}`).join(", ")}</dd>
            </div>
          </dl>
        </article>
      {/each}
      {#if list.length === 0}<p class="user-note">{locale.ui("No models match your search.")}</p>{/if}
    </div>
    <Pagination page={pg.page} pageSize={pg.pageSize} pageCount={pg.pageCount} total={pg.total} onPage={pg.setPage} onPageSize={pg.setPageSize} />
  </Async>
</section>
