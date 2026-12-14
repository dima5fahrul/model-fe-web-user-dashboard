<script lang="ts">
  import type { RouteSnapshot } from "sv-router";
  import { createListPager } from "../../../shared/application/listPager.svelte";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import type { UiMessage } from "../../../shared/i18n/messages";
  import Modal from "../../../shared/ui/Modal.svelte";
  import Pagination from "../../../shared/ui/Pagination.svelte";
  import SourceLine from "../../../shared/ui/SourceLine.svelte";
  import { createLibrary, errorCode, loadLibraryEntry } from "../application/library.svelte";
  import { downloadName, filterLibrary, libraryKind, type LibraryEntry, type LibraryKind } from "../domain/library";
  import "./library.css";

  const COPY: Record<LibraryKind, { eyebrow: UiMessage; title: UiMessage; subtitle: UiMessage; search: UiMessage; empty: UiMessage }> = {
    prompts: {
      eyebrow: "Library", title: "Prompts", search: "Search prompts",
      subtitle: "Ready-made prompts published by your workspace admin. Open one to read, copy or download it.",
      empty: "No prompts have been published for you yet.",
    },
    skills: {
      eyebrow: "Library", title: "Skills", search: "Search skills",
      subtitle: "Agent skills published by your workspace admin. Copy or download the SKILL.md content and add it to your agent.",
      empty: "No skills have been published for you yet.",
    },
  };

  // One page for /me/prompts and /me/skills (P:UserPromptsPage / UserSkillsPage pass the kind).
  let { route }: { route: RouteSnapshot } = $props();
  const kind = $derived(libraryKind(route.pathname));
  const c = $derived(COPY[kind]);
  const library = createLibrary(() => kind);

  let q = $state("");
  let open = $state<LibraryEntry | null>(null);
  let versionNo = $state<number | null>(null);
  let copied = $state(false);
  let actionError = $state<string | null>(null);

  const failure = $derived(library.failure ? errorCode(library.failure) : null);
  // The prototype shows an empty list once the read failed (items = []), "Loading..." before.
  const items = $derived(library.data ? library.data : failure ? [] : library.loading ? null : []);
  const errorShown = $derived(actionError ?? failure);
  const error = $derived(errorShown ? locale.feedback(errorShown) : null);
  const list = $derived(filterLibrary(items ?? [], q));
  const pg = createListPager(() => list, () => `${q}|${kind}`, 20);

  async function openEntry(e: LibraryEntry) {
    copied = false;
    versionNo = null;
    open = e;
    const res = await loadLibraryEntry(kind, e.id);
    if (res.ok) open = res.entry;
    else actionError = res.code;
  }

  const shown = $derived(open?.versions?.find((v) => v.version_number === versionNo));
  const text = $derived(shown ? shown.content : open?.content ?? "");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      actionError = "CLIPBOARD_DENIED";
    }
  }

  function download() {
    if (!open) return;
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = downloadName(kind, open.name);
    a.click();
    URL.revokeObjectURL(url);
  }

  const date = (iso: string) => new Date(iso).toLocaleDateString(locale.intlLocale);
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui(c.eyebrow)}</span>
      <h1>{locale.ui(c.title)}</h1>
      <p>{locale.ui(c.subtitle)}</p>
    </div>
  </header>
  {#if error}<div class="admin-error" role="alert">{error}</div>{/if}

  <div class="library-toolbar">
    <input type="search" bind:value={q} placeholder={locale.ui(c.search)} aria-label={locale.ui(c.search)} />
  </div>

  {#if items === null}<p class="user-note">{locale.ui("Loading...")}</p>{/if}
  {#if items !== null && items.length === 0 && !error}<p class="user-note">{locale.ui(c.empty)}</p>{/if}
  {#if items !== null && items.length > 0 && list.length === 0}<p class="user-note">{locale.ui("No results match your search.")}</p>{/if}

  <div class="library-grid">
    {#each pg.pageItems as i (i.id)}
      <button type="button" class="library-card" onclick={() => openEntry(i)}>
        <div class="library-card-head">
          <strong>{i.name}</strong>
          <span class="admin-badge admin-badge-disabled">{i.scope === "platform" ? locale.ui("Platform") : locale.ui("My workspace")}</span>
        </div>
        {#if i.description}<p>{i.description}</p>{/if}
        <div class="library-tags">{#each i.tags as tag (tag)}<span class="library-tag">{tag}</span>{/each}</div>
        <span class="library-sub">v{i.version_number} · {date(i.updated_at)}</span>
      </button>
    {/each}
  </div>
  <Pagination page={pg.page} pageSize={pg.pageSize} pageCount={pg.pageCount} total={pg.total} onPage={pg.setPage} onPageSize={pg.setPageSize} />

  <Modal open={open !== null} title={open?.name ?? ""} onClose={() => (open = null)}>
    {#if open}
      <div class="library-modal-wide">
        {#if open.description}<p class="admin-modal-message">{open.description}</p>{/if}
        {#if open.variables && open.variables.length > 0}
          <p class="library-sub">{locale.ui("Variables")}: {open.variables.map((v) => `{{${v}}}`).join(", ")}</p>
        {/if}
        {#if open.versions && open.versions.length > 1}
          <div class="admin-field-row">
            <label>
              {locale.ui("Version")}
              <select value={versionNo ?? open.version_number} onchange={(e) => (versionNo = Number(e.currentTarget.value))}>
                {#each open.versions as v (v.id)}
                  <option value={v.version_number}>v{v.version_number}{v.version_number === open.version_number ? ` (${locale.ui("current")})` : ""} · {date(v.created_at)}</option>
                {/each}
              </select>
            </label>
          </div>
        {/if}
        <pre class="library-pre">{text}</pre>
        <SourceLine item={open} className="library-source library-source-block" />
        <div class="library-detail-actions">
          <button type="button" class="admin-button" onclick={copy}>{copied ? locale.ui("Copied") : locale.ui("Copy")}</button>
          <button type="button" class="admin-button admin-button-secondary" onclick={download}>{locale.ui("Download")}</button>
          <button type="button" class="admin-button admin-button-secondary" onclick={() => (open = null)}>{locale.ui("Close")}</button>
        </div>
      </div>
    {/if}
  </Modal>
</section>
