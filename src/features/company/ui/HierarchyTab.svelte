<script lang="ts">
  import Icon from "../../../shared/ui/Icon.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import ConfirmDialog from "../../../shared/ui/ConfirmDialog.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";
  import SegmentedTabs from "../../../shared/ui/SegmentedTabs.svelte";
  import type { OrgInfo, OrgUnit } from "../../../shared/domain/org";
  import { unitPath, unitTree } from "../../../shared/domain/org";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { addUnit, createUnits, removeUnit, renameUnit } from "../application/company.svelte";
  import { childKind, childrenOf, flip, initials, stepZoom, unitCode, ZOOMS } from "../domain/hierarchy";
  import ChartNode from "./ChartNode.svelte";
  import { kindName } from "./kindName";
  import OrgKeys from "./OrgKeys.svelte";
  import "./hierarchy.css";

  type Edit = { mode: "add"; parent: OrgUnit | null } | { mode: "rename"; unit: OrgUnit } | null;
  type View = "chart" | "list";
  type Panel = "units" | "keys";

  let { base, org, onShowAllKeys, onKeysChanged }: { base: string; org: OrgInfo; onShowAllKeys: () => void; onKeysChanged: () => void } = $props();
  const units = createUnits(() => base);
  // The chart needs width; phones start on the list.
  let view = $state<View>(window.matchMedia("(max-width: 700px)").matches ? "list" : "chart");
  // undefined: the company itself.
  let selected = $state<string | undefined>(undefined);
  let panel = $state<Panel>("units");
  let closed = $state.raw<Set<string>>(new Set());
  let opened = $state.raw<Set<string>>(new Set());
  let zoom = $state(90);
  let search = $state("");
  let edit = $state.raw<Edit>(null);
  let name = $state("");
  let busy = $state(false);
  let formError = $state<string | null>(null);
  let actionError = $state<string | null>(null);
  let deleting = $state.raw<OrgUnit | null>(null);
  let canvas = $state<HTMLDivElement>();

  const list = $derived(units.data ?? []);
  const current = $derived(list.find((u) => u.id === selected));
  const suspended = $derived(org.status !== "active");
  const isLeaf = $derived(current?.kind === "department");
  const activePanel = $derived<Panel>(isLeaf ? "keys" : panel);
  const children = $derived(childrenOf(list, current?.id));
  const found = $derived(children.filter((u) => u.name.toLowerCase().includes(search.trim().toLowerCase())));
  const childKindName = (parent: OrgUnit | null) => kindName(childKind(parent));
  const blocked = $derived(suspended ? locale.ui("This company account is suspended.") : org.balance_usd <= 0 ? locale.ui("The company balance is empty. Top up to create an API key.") : undefined);

  // Start with the top of the chart in the middle of the canvas, whatever its width.
  const loaded = $derived(units.data !== null);
  $effect(() => {
    void loaded; void view; void zoom;
    const el = canvas;
    if (el) el.scrollTo((el.scrollWidth - el.clientWidth) / 2, 0);
  });

  function select(id: string | undefined) { selected = id; search = ""; }
  function open(next: Edit) {
    name = next?.mode === "rename" ? next.unit.name : "";
    formError = null;
    edit = next;
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!edit) return;
    if (!name.trim()) { formError = locale.ui("Enter a name."); return; }
    busy = true;
    formError = null;
    const res = edit.mode === "add" ? await addUnit(base, name, edit.parent) : await renameUnit(base, edit.unit, name);
    if (res.ok) {
      if (edit.mode === "add") { const next = new Set(closed); next.delete(edit.parent?.id ?? "company"); closed = next; } // show the new unit
      edit = null;
      await units.reload();
    } else {
      formError = res.error;
    }
    busy = false;
  }

  async function remove() {
    if (!deleting) return;
    const { id, parent_id } = deleting;
    deleting = null;
    actionError = null;
    const res = await removeUnit(base, id);
    if (res.ok) {
      if (selected === id) select(parent_id ?? undefined);
      await units.reload();
    } else {
      actionError = res.error;
    }
  }
</script>

<div class="org-hierarchy">
  <div class="org-board">
    <div class="org-board-head">
      <h2>{locale.ui("Organisation structure")}</h2>
      <SegmentedTabs label={locale.ui("View")} value={view} onChange={(v) => (view = v)}
        options={[{ value: "chart", text: locale.ui("Hierarchy view") }, { value: "list", text: locale.ui("List view") }]} />
    </div>
    {#if actionError}<div class="admin-error" role="alert">{actionError}</div>{/if}
    <Async loading={units.loading && !units.data} error={units.error} onRetry={units.reload}>
      {#if view === "chart"}
        <div class="org-canvas-wrap">
          <div class="org-canvas" bind:this={canvas}>
            <ul class="org-chart" style={`zoom: ${zoom / 100};`}>
              <ChartNode units={list} {org} {selected} {closed} {opened} disabled={suspended}
                onSelect={select} onToggleBranch={(k) => (closed = flip(closed, k))} onToggleMore={(k) => (opened = flip(opened, k))} onAdd={(parent) => open({ mode: "add", parent })} />
            </ul>
          </div>
          <div class="org-zoom" role="group" aria-label={locale.ui("Zoom")}>
            <button type="button" aria-label={locale.ui("Zoom out")} disabled={zoom === ZOOMS[0]} onclick={() => (zoom = stepZoom(zoom, -1))}>−</button>
            <button type="button" class="org-zoom-value" title={locale.ui("Reset zoom")} onclick={() => (zoom = 100)}>{zoom}%</button>
            <button type="button" aria-label={locale.ui("Zoom in")} disabled={zoom === ZOOMS[ZOOMS.length - 1]} onclick={() => (zoom = stepZoom(zoom, 1))}>+</button>
          </div>
        </div>
      {:else}
        <ul class="org-rows">
          <li><button type="button" aria-pressed={selected === undefined} onclick={() => select(undefined)}><span class="org-code">ORG</span><strong>{org.name}</strong><small>{locale.ui("{count} active keys", { count: org.active_keys })}</small></button></li>
          {#each unitTree(list) as { unit, depth } (unit.id)}
            <li style={`padding-left: ${(depth + 1) * 18}px;`}>
              <button type="button" aria-pressed={selected === unit.id} onclick={() => select(unit.id)}><span class="org-code">{unitCode(unit)}</span><strong>{unit.name}</strong><small>{locale.ui("{count} active keys", { count: unit.active_keys })}</small></button>
            </li>
          {/each}
        </ul>
      {/if}
    </Async>
  </div>

  <aside class="org-panel" aria-label={locale.ui("Unit details")}>
    <div class="org-panel-top">
      <span class="org-code">{unitCode(current)}</span>
      <strong>{current ? locale.ui("Unit details") : locale.ui("Company details")}</strong>
      <button type="button" class="admin-button org-panel-open" onclick={onShowAllKeys}>{locale.ui("All API keys")} <Icon name="arrowUpRight" size={13} /></button>
    </div>
    <div class="org-identity">
      <span class={`org-avatar is-large level-${current?.kind ?? "company"}`} aria-hidden="true">{initials(current?.name ?? org.name)}</span>
      <div>
        <h3>{current?.name ?? org.name}</h3>
        <span>{current ? `${kindName(current.kind)} · ${unitPath(list, current.id)}` : org.address}</span>
      </div>
      {#if current}
        <div class="org-identity-actions">
          <button type="button" class="org-soft" disabled={suspended} onclick={() => open({ mode: "rename", unit: current })}><Icon name="edit" size={14} /> {locale.ui("Rename")}</button>
          <button type="button" class="org-soft is-danger" aria-label={locale.ui("Delete")} title={locale.ui("Delete")} onclick={() => (deleting = current ?? null)}><Icon name="trash" size={14} /></button>
        </div>
      {/if}
    </div>
    {#if !isLeaf}
      <SegmentedTabs label={locale.ui("Unit details")} value={activePanel} onChange={(v) => (panel = v)}
        options={[{ value: "units", text: locale.ui("Sub-units") }, { value: "keys", text: locale.ui("API keys") }]} />
    {/if}
    {#if activePanel === "units"}
      <div class="org-sub">
        <div class="org-sub-head">
          <h4>{locale.ui("Sub-units")} <span class="org-count">{children.length}</span></h4>
          <button type="button" class="org-add" disabled={suspended} onclick={() => open({ mode: "add", parent: current ?? null })}><span class="org-add-plus" aria-hidden="true">+</span><span class="org-add-text">{locale.ui("Add {kind}", { kind: childKindName(current ?? null) })}</span></button>
        </div>
        <input type="search" class="org-search" bind:value={search} placeholder={locale.ui("Search units")} aria-label={locale.ui("Search units")} />
        {#if found.length === 0}
          <p class="org-empty">{children.length === 0 ? locale.ui("No units here yet.") : locale.ui("No units match your search.")}</p>
        {:else}
          <div class="org-table-wrap">
            <table class="org-table">
              <thead><tr><th>{locale.ui("Name")}</th><th>{locale.ui("Sub-units")}</th><th>{locale.ui("Active keys")}</th></tr></thead>
              <tbody>
                {#each found as u (u.id)}
                  <tr>
                    <td><button type="button" onclick={() => select(u.id)}><span class={`org-avatar level-${u.kind}`} aria-hidden="true">{initials(u.name)}</span>{u.name}</button></td>
                    <td>{childrenOf(list, u.id).length}</td>
                    <td><span class="org-count">{u.active_keys}</span></td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>
    {:else}
      {#key selected ?? "all"}
        <OrgKeys {base} unitId={selected} units={list} onChanged={() => { void units.reload(); onKeysChanged(); }}
          describe={selected === undefined ? (k) => unitPath(list, k.org_unit_id) || locale.ui("No unit") : undefined}
          {blocked} />
      {/key}
    {/if}
  </aside>

  <Modal open={edit !== null} title={edit?.mode === "rename" ? locale.ui("Rename") : locale.ui("Add {kind}", { kind: childKindName(edit?.mode === "add" ? edit.parent : null) })} onClose={() => (edit = null)}>
    <LocalizedForm class="admin-form admin-modal-form" onsubmit={submit}>
      {#if formError}<div class="admin-error" role="alert">{formError}</div>{/if}
      <label>{locale.ui("Name")} *<input bind:value={name} maxlength={80} required /></label>
      <div class="admin-modal-actions">
        <button type="button" class="admin-button admin-button-secondary" onclick={() => (edit = null)}>{locale.ui("Cancel")}</button>
        <button class="admin-button" type="submit" disabled={busy}>{busy ? locale.ui("Saving...") : locale.ui("Save changes")}</button>
      </div>
    </LocalizedForm>
  </Modal>
  <ConfirmDialog open={deleting !== null} danger {busy} title={locale.ui("Delete this unit?")}
    message={deleting ? locale.ui("{name} will be deleted. A unit with units below it or active keys cannot be deleted.", { name: deleting.name }) : ""}
    confirmLabel={locale.ui("Delete")} onConfirm={remove} onCancel={() => (deleting = null)} />
</div>
