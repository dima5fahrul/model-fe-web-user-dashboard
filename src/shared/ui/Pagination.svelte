<script lang="ts">
  import { PAGE_SIZES } from "../domain/pagination";
  import { locale } from "../i18n/locale.svelte";
  import "./Pagination.css";

  // Page numbers with ellipses: 1 ... 4 5 [6] 7 8 ... 20
  function pageList(page: number, count: number): (number | "gap-l" | "gap-r")[] {
    if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
    const out: (number | "gap-l" | "gap-r")[] = [1];
    const from = Math.max(2, page - 1);
    const to = Math.min(count - 1, page + 1);
    if (from > 2) out.push("gap-l");
    for (let p = from; p <= to; p++) out.push(p);
    if (to < count - 1) out.push("gap-r");
    out.push(count);
    return out;
  }

  // Flat counterpart of the prototype's PaginationState (see domain/pagination's paginate()).
  let { page, pageSize, pageCount, total, onPage, onPageSize }: {
    page: number; pageSize: number; pageCount: number; total: number;
    onPage: (page: number) => void; onPageSize: (size: number) => void;
  } = $props();

  const start = $derived((page - 1) * pageSize + 1);
  const end = $derived(Math.min(total, page * pageSize));
  const pages = $derived(pageList(page, pageCount));
  const n = (v: number) => v.toLocaleString(locale.intlLocale);
</script>

<!-- Nothing to page through: hide the bar entirely. -->
{#if total > PAGE_SIZES[0]}
  <nav class="pager" aria-label={locale.ui("Pagination")}>
    <span class="pager-info">{locale.ui("Showing {from}-{to} of {total}", { from: n(start), to: n(end), total: n(total) })}</span>
    <div class="pager-controls">
      <label class="pager-size">
        <span>{locale.ui("Rows per page")}</span>
        <select value={pageSize} onchange={(e) => onPageSize(Number(e.currentTarget.value))}>
          {#each PAGE_SIZES as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </label>
      <button type="button" class="pager-btn" onclick={() => onPage(page - 1)} disabled={page <= 1} aria-label={locale.ui("Previous page")}>‹</button>
      {#each pages as p (p)}
        {#if typeof p === "string"}
          <span class="pager-gap" aria-hidden="true">…</span>
        {:else}
          <button type="button" class={`pager-btn${p === page ? " is-active" : ""}`} onclick={() => onPage(p)} aria-current={p === page ? "page" : undefined} aria-label={locale.ui("Page {n}", { n: p })}>{p}</button>
        {/if}
      {/each}
      <button type="button" class="pager-btn" onclick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label={locale.ui("Next page")}>›</button>
    </div>
  </nav>
{/if}
