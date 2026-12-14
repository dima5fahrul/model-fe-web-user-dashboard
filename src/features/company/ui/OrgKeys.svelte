<script lang="ts">
  import type { OrgKey, OrgUnit } from "../../../shared/domain/org";
  import { unitPath, unitTree } from "../../../shared/domain/org";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import ConfirmDialog from "../../../shared/ui/ConfirmDialog.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";
  import Select from "../../../shared/ui/Select.svelte";
  import { checkLimits, creditWarning, emptyLimits, keyState, limitsDraftFor, LimitsFields, type LimitsDraft } from "../../keys";
  import { createOrgKey, createOrgKeys, endOrgKey, modelsPath, saveOrgKeyLimits } from "../application/company.svelte";
  import { usdFormat } from "./usd";

  const NO_UNIT = "none";

  // Company keys (base /api/v1/org/:id). unitId undefined lists every key.
  let { base, unitId, units, describe, blocked, onChanged }: {
    base: string; unitId?: string | null; units?: OrgUnit[]; onChanged?: () => void; describe?: (key: OrgKey) => string; blocked?: string;
  } = $props();
  const keys = createOrgKeys(() => base);
  // null: closed, "new": create form, otherwise the key being edited.
  let form = $state.raw<"new" | OrgKey | null>(null);
  let name = $state("");
  // Used when the list is not already narrowed to one unit.
  let unitPick = $state(NO_UNIT);
  let limits = $state.raw<LimitsDraft>(emptyLimits);
  let busy = $state(false);
  let formError = $state<string | null>(null);
  let actionError = $state<string | null>(null);
  // The full secret lives only here, while its dialog is open; it is never stored or logged.
  let created = $state<string | null>(null);
  let copied = $state(false);
  let ending = $state.raw<{ key: OrgKey; remove: boolean } | null>(null);

  const shown = $derived((keys.data ?? []).filter((k) => unitId === undefined || (k.org_unit_id ?? null) === unitId));
  const usd = $derived(usdFormat(locale.intlLocale));
  const editing = $derived(form !== null && form !== "new" ? form : undefined);
  const unitOptions = $derived([
    { value: NO_UNIT, label: locale.ui("No unit") },
    ...unitTree(units ?? []).map(({ unit }) => ({ value: unit.id, label: unitPath(units ?? [], unit.id) })),
  ]);

  let copyTimer = 0;
  $effect(() => () => window.clearTimeout(copyTimer));

  function openCreate() { name = ""; unitPick = NO_UNIT; limits = emptyLimits; formError = null; form = "new"; }
  function openEdit(k: OrgKey) { limits = limitsDraftFor(k); formError = null; form = k; }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (form === null) return;
    const bad = checkLimits(limits);
    if (bad) { formError = bad; return; }
    busy = true;
    formError = null;
    const res = form === "new"
      ? await createOrgKey(base, name, unitId || (unitPick === NO_UNIT ? undefined : unitPick), limits)
      : await saveOrgKeyLimits(base, form.id, limits);
    if (res.ok) {
      if (form === "new") created = res.value as string;
      form = null;
      onChanged?.(); // unit and company key counts change too
      await keys.reload();
    } else {
      formError = res.error;
    }
    busy = false;
  }

  async function end() {
    if (!ending) return;
    const { key, remove } = ending;
    ending = null;
    actionError = null;
    const res = await endOrgKey(base, key.id, remove);
    if (res.ok) {
      onChanged?.();
      await keys.reload();
    } else {
      actionError = res.error;
    }
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    copied = true;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => (copied = false), 1500);
  }

  const line = (k: OrgKey) => {
    const parts = [
      k.expires_at ? locale.ui("Expires {date}", { date: new Date(k.expires_at).toLocaleString(locale.intlLocale) }) : locale.ui("Never expires"),
      locale.ui("Quota used {used} of {quota}", { used: usd(k.quota_spent_usd ?? 0), quota: k.quota_usd == null ? locale.ui("Unlimited") : usd(k.quota_usd) }),
    ];
    if (k.rpm_limit != null) parts.push(locale.ui("RPM {count}", { count: k.rpm_limit.toLocaleString(locale.intlLocale) }));
    if (k.tpm_limit != null) parts.push(locale.ui("TPM {count}", { count: k.tpm_limit.toLocaleString(locale.intlLocale) }));
    if ((k.allowed_models ?? []).length > 0) parts.push(locale.ui("{count} supported models", { count: k.allowed_models!.length }));
    if ((k.ip_allowlist ?? []).length > 0) parts.push(locale.ui("{count} allowed IPs", { count: k.ip_allowlist!.length }));
    return parts.join(" · ");
  };
  const stateLabel = (s: ReturnType<typeof keyState>) =>
    s === "active" ? locale.ui("Active") : s === "expired" ? locale.ui("Expired") : s === "quota" ? locale.ui("Quota reached") : locale.ui("Revoked");
  const endMessage = (e: { key: OrgKey; remove: boolean }) => {
    const n = { name: e.key.name || e.key.key_prefix };
    if (e.key.status !== "active") return locale.ui("{name} will be removed from your list. This cannot be undone.", n);
    return e.remove
      ? locale.ui("{name} will be removed from your list and stop working immediately. This cannot be undone.", n)
      : locale.ui("Tools using {name} will stop working immediately. This cannot be undone.", n);
  };
</script>

<div class="org-keys">
  <div class="org-section-head">
    <h3>{locale.ui("API keys")}</h3>
    <button type="button" class="admin-button" disabled={!!blocked} title={blocked} onclick={openCreate}>{locale.ui("Create key")}</button>
  </div>
  {#if blocked}<p class="user-note">{blocked}</p>{/if}
  {#if actionError}<div class="admin-error" role="alert">{actionError}</div>{/if}
  <Async loading={keys.loading && !keys.data} error={keys.error} onRetry={keys.reload} empty={shown.length === 0} emptyText={locale.ui("No API keys yet.")}>
    <div class="user-list">
      {#each shown as k (k.id)}
        {@const state = keyState(k)}
        <div class="user-list-row">
          <div class="org-key-info">
            <strong>{k.name || locale.ui("Unnamed key")}</strong>
            <code class="user-code-inline">{k.key_prefix}••••••••</code>
            {#if describe}<span class="user-muted">{describe(k)}</span>{/if}
            {#if k.status === "active"}<span class="user-muted">{line(k)}</span>{/if}
            {#if k.status === "active" && creditWarning(k)}<span class="user-muted">{locale.ui("Credit threshold reached")}</span>{/if}
          </div>
          <div class="user-key-actions">
            <span class={`admin-badge ${state === "active" ? "admin-badge-active" : "admin-badge-disabled"}`}>{stateLabel(state)}</span>
            {#if k.status === "active"}<button type="button" class="admin-button admin-button-secondary" onclick={() => openEdit(k)}>{locale.ui("Edit limits")}</button>{/if}
            {#if k.status === "active"}<button type="button" class="admin-button admin-button-danger" onclick={() => (ending = { key: k, remove: false })}>{locale.ui("Revoke")}</button>{/if}
            <button type="button" class="admin-button admin-button-secondary" onclick={() => (ending = { key: k, remove: true })}>{locale.ui("Delete")}</button>
          </div>
        </div>
      {/each}
    </div>
  </Async>

  <Modal open={form !== null} title={form === "new" ? locale.ui("Create key") : locale.ui("Edit limits")} onClose={() => (form = null)}>
    <LocalizedForm class="admin-form admin-modal-form smart-modal-form" onsubmit={submit}>
      {#if formError}<div class="admin-error" role="alert">{formError}</div>{/if}
      {#if form === "new"}<label>{locale.ui("Key name")}<input bind:value={name} maxlength={60} placeholder="VS Code" /></label>{/if}
      {#if form === "new" && unitId === undefined && units && units.length > 0}
        <Select label={locale.ui("Unit")} value={unitPick} onValueChange={(v) => (unitPick = v)} options={unitOptions} />
      {/if}
      <LimitsFields value={limits} onChange={(v) => (limits = v)} edit={editing} modelsPath={modelsPath(base)} />
      <div class="admin-modal-actions">
        <button type="button" class="admin-button admin-button-secondary" onclick={() => (form = null)}>{locale.ui("Cancel")}</button>
        <button class="admin-button" type="submit" disabled={busy}>{busy ? locale.ui("Saving...") : form === "new" ? locale.ui("Create key") : locale.ui("Save changes")}</button>
      </div>
    </LocalizedForm>
  </Modal>
  <Modal open={created !== null} title={locale.ui("Your new key")} onClose={() => (created = null)}>
    <p class="admin-modal-message">{locale.ui("Copy this key now. For your security it cannot be shown again.")}</p>
    <pre class="user-code">{created}</pre>
    <div class="admin-modal-actions">
      <button type="button" class="admin-button admin-button-secondary" onclick={() => { if (created) void copy(created); }}><Icon name={copied ? "check" : "key"} size={15} /> {copied ? locale.ui("Copied") : locale.ui("Copy key")}</button>
      <button type="button" class="admin-button" onclick={() => (created = null)}>{locale.ui("Done")}</button>
    </div>
  </Modal>
  <ConfirmDialog open={ending !== null} danger {busy} title={ending?.remove ? locale.ui("Delete this key?") : locale.ui("Revoke this key?")}
    message={ending ? endMessage(ending) : ""}
    confirmLabel={ending?.remove ? locale.ui("Delete") : locale.ui("Revoke")} onConfirm={end} onCancel={() => (ending = null)} />
</div>
