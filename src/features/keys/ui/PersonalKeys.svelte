<script lang="ts">
  import Icon from "../../../shared/ui/Icon.svelte";
  import ConfirmDialog from "../../../shared/ui/ConfirmDialog.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import type { MeKey } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { p } from "../../../shared/routing/router";
  import Async from "../../../shared/ui/Async.svelte";
  import { createBalanceEmpty, EmptyBalanceBanner } from "../../billing";
  import { formatters } from "../../usage";
  import { checkLimits, createConfig, createKey, createKeys, removeKey, revokeKey } from "../application/keys.svelte";
  import { creditWarning, emptyLimits, keyState, type LimitsDraft } from "../domain/limits";
  import LimitsFields from "./LimitsFields.svelte";
  import "../../../shared/ui/styles/smart.css";

  const f = $derived(formatters(locale.intlLocale));
  const keys = createKeys();
  const config = createConfig();
  const smartOn = $derived(config.data?.smart_routing === true);
  const noBalance = createBalanceEmpty(); // a new key needs credit first
  let creating = $state(false);
  let name = $state("");
  let limits = $state.raw<LimitsDraft>(emptyLimits);
  let busy = $state(false);
  let formError = $state<string | null>(null);
  // The full secret lives only here, while its dialog is open; it is never stored or logged.
  let created = $state<string | null>(null);
  let copied = $state(false);
  let revoking = $state.raw<MeKey | null>(null);
  let deleting = $state.raw<MeKey | null>(null);
  let actionError = $state<string | null>(null);
  const fmt = (v: string | null) => (v ? new Date(v).toLocaleString(locale.intlLocale) : "-");

  let copyTimer = 0;
  $effect(() => () => window.clearTimeout(copyTimer));

  async function create(e: SubmitEvent) {
    e.preventDefault();
    formError = null;
    const bad = checkLimits(limits);
    if (bad) { formError = bad; return; }
    busy = true;
    const res = await createKey(name, limits);
    if (res.ok) {
      creating = false;
      name = "";
      limits = emptyLimits;
      created = res.value;
      await keys.reload();
    } else {
      formError = res.error;
    }
    busy = false;
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard may be blocked */ }
    copied = true;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => (copied = false), 1500);
  }

  // Optimistic: the dialog closes and the row changes at once; undone if the server refuses.
  async function revoke() {
    if (!revoking) return;
    actionError = null;
    const id = revoking.id;
    revoking = null;
    actionError = await revokeKey(keys, id);
  }

  async function remove() {
    if (!deleting) return;
    actionError = null;
    const id = deleting.id;
    deleting = null;
    actionError = await removeKey(keys, id);
  }

  const limitLine = (k: MeKey) => {
    const quota = k.quota_usd == null ? locale.ui("Unlimited") : f.usd(k.quota_usd);
    const ips = k.ip_allowlist ?? [];
    const parts = [
      k.expires_at ? locale.ui("Expires {date}", { date: fmt(k.expires_at) }) : locale.ui("Never expires"),
      locale.ui("Quota used {used} of {quota}", { used: f.usd(k.quota_spent_usd ?? 0), quota }),
      ips.length === 0 ? locale.ui("Any IP address") : locale.ui("{count} allowed IPs", { count: ips.length }),
    ];
    if (k.rpm_limit != null) parts.push(locale.ui("RPM {count}", { count: k.rpm_limit.toLocaleString(locale.intlLocale) }));
    if (k.tpm_limit != null) parts.push(locale.ui("TPM {count}", { count: k.tpm_limit.toLocaleString(locale.intlLocale) }));
    if ((k.allowed_models ?? []).length > 0) parts.push(locale.ui("{count} supported models", { count: k.allowed_models!.length }));
    return parts.join(" · ");
  };
  const stateLabel = (s: ReturnType<typeof keyState>) =>
    s === "active" ? locale.ui("Active") : s === "expired" ? locale.ui("Expired") : s === "quota" ? locale.ui("Quota reached") : locale.ui("Revoked");
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui("Developer")}</span>
      <h1>{locale.ui("API keys")}</h1>
      <p>{locale.ui("Your AI access, wherever you work.")}</p>
    </div>
    <button type="button" class="admin-button" disabled={noBalance.value} title={noBalance.value ? locale.ui("Your balance is empty. Top up to create an API key.") : undefined} onclick={() => { formError = null; creating = true; }}>{locale.ui("Create key")}</button>
  </header>
  <EmptyBalanceBanner />
  {#if smartOn}<p class="smart-intro">{locale.ui("Smart Routing keys pick the model for each request.")} {#if noBalance.value}{locale.ui("Create Smart Routing key")}{:else}<a href={p("/me/smart-routing") + "?new=1"}>{locale.ui("Create Smart Routing key")}</a>{/if}</p>{/if}
  <p class="user-note">{locale.ui("A key is shown in full only once, when you create it. Usage from tools you connect it to is deducted from your balance. None of these is a provider's own API key.")}</p>
  {#if actionError}<div class="admin-error" role="alert">{actionError}</div>{/if}

  <Async loading={keys.loading} error={keys.error} onRetry={keys.reload} skeleton="table" empty={(keys.data?.length ?? 0) === 0} emptyText={locale.ui("No API keys yet.")}>
    <div class="user-list">
      {#each keys.data ?? [] as k (k.id)}
        {@const state = keyState(k)}
        <div class="user-list-row">
          <div>
            <strong>{k.name || locale.ui("Unnamed key")}</strong>
            {#if k.routing_mode === "smart"}<span class="smart-badge smart-key-tag">{locale.ui("Smart")}</span>{/if}
            <code class="user-code-inline">{k.key_prefix}••••••••</code>
            {#if k.routing_mode === "smart"}<span class="user-muted">{k.smart_custom ? locale.ui("Your own models per tier") : locale.ui("Preset: {name}", { name: locale.label(k.smart_class_name ?? locale.ui("Default")) })} · <a href={p("/me/smart-routing")}>{locale.ui("Smart Routing details")}</a></span>{/if}
            <span class="user-muted">{locale.ui("Created {date}", { date: fmt(k.created_at) })} · {locale.ui("Last used {date}", { date: fmt(k.last_used_at) })}</span>
            {#if k.status === "active"}<span class="user-muted">{limitLine(k)}</span>{/if}
            {#if k.status === "active" && creditWarning(k)}<span class="user-muted">{locale.ui("Credit threshold reached")}</span>{/if}
          </div>
          <div class="user-key-actions">
            <span class={`admin-badge ${state === "active" ? "admin-badge-active" : "admin-badge-disabled"}`}>{stateLabel(state)}</span>
            {#if k.status === "active"}<button type="button" class="admin-button admin-button-danger" onclick={() => (revoking = k)}>{locale.ui("Revoke")}</button>{/if}
            <button type="button" class="admin-button admin-button-secondary" onclick={() => (deleting = k)}>{locale.ui("Delete")}</button>
          </div>
        </div>
      {/each}
    </div>
  </Async>
  <p class="user-note">{locale.ui("Set up a tool")}: <a href={p("/me/guides")}>{locale.ui("Integration guides")}</a></p>

  <Modal open={creating} title={locale.ui("Create key")} onClose={() => (creating = false)}>
    <LocalizedForm class="admin-form admin-modal-form smart-modal-form" onsubmit={create}>
      {#if formError}<div class="admin-error" role="alert">{formError}</div>{/if}
      <label>{locale.ui("Key name")}<input bind:value={name} maxlength={60} placeholder="VS Code" /></label>
      <LimitsFields value={limits} onChange={(v) => (limits = v)} />
      <div class="admin-modal-actions">
        <button type="button" class="admin-button admin-button-secondary" onclick={() => (creating = false)}>{locale.ui("Cancel")}</button>
        <button class="admin-button" type="submit" disabled={busy}>{busy ? locale.ui("Creating...") : locale.ui("Create key")}</button>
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

  <ConfirmDialog open={revoking !== null} danger {busy} title={locale.ui("Revoke this key?")}
    message={revoking ? locale.ui("Tools using {name} will stop working immediately. This cannot be undone.", { name: revoking.name || revoking.key_prefix }) : ""}
    confirmLabel={locale.ui("Revoke")} onConfirm={revoke} onCancel={() => (revoking = null)} />
  <ConfirmDialog open={deleting !== null} danger {busy} title={locale.ui("Delete this key?")}
    message={deleting ? (deleting.status === "active" ? locale.ui("{name} will be removed from your list and stop working immediately. This cannot be undone.", { name: deleting.name || deleting.key_prefix }) : locale.ui("{name} will be removed from your list. This cannot be undone.", { name: deleting.name || deleting.key_prefix })) : ""}
    confirmLabel={locale.ui("Delete")} onConfirm={remove} onCancel={() => (deleting = null)} />
</section>
