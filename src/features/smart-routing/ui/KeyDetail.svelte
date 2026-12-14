<script lang="ts">
  import type { ApiResource } from "../../../shared/application/resource.svelte";
  import type { MeKey, MeModel, MeSmartClass, MeSmartKeyStat, MeSmartTier } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import ConfirmDialog from "../../../shared/ui/ConfirmDialog.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";
  import { checkLimits, createSetupState, emptyLimits, keyState, limitsDraftFor, limitsPayload, LimitsFields, revokeKey, SetupPicker, type LimitsDraft } from "../../keys";
  import { formatters } from "../../usage";
  import { patchKey, saveLimits, saveRouting } from "../application/smartRouting.svelte";
  import StateBadge from "./StateBadge.svelte";

  // One smart key: savings in the period, its setup and limits (each editable), and revoke.
  // The page mounts it afresh for every key, so the edit state starts clean (P: reset on id change).
  let { k, stat, statsAvailable, classes, tiers, chatModels, keys, onClose, onRevoked }: {
    k: MeKey | null; stat?: MeSmartKeyStat; statsAvailable: boolean;
    classes: MeSmartClass[]; tiers: MeSmartTier[]; chatModels: MeModel[];
    keys: ApiResource<MeKey[]>; onClose: () => void; onRevoked: () => void;
  } = $props();
  const f = $derived(formatters(locale.intlLocale));
  const s = createSetupState(() => classes, () => tiers, () => chatModels);
  let editing = $state<"setup" | "limits" | null>(null);
  let limits = $state.raw<LimitsDraft>(emptyLimits);
  let busy = $state(false);
  let error = $state<string | null>(null);
  let notice = $state<string | null>(null);
  let revoking = $state(false);
  const ks = $derived(k ? keyState(k) : "revoked");
  const quotaText = $derived(k?.quota_usd == null ? locale.ui("Unlimited") : f.usd(k.quota_usd));
  const ips = $derived(k?.ip_allowlist ?? []);
  const rows = $derived(stat?.by_tier ?? []);

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (!k) return;
    error = null;
    if (editing === "limits") {
      const bad = checkLimits(limits);
      if (bad) { error = bad; return; }
    } else if (!s.valid) { error = locale.ui("Choose a model for every tier."); return; }
    if (editing === "limits") {
      // Optimistic: show the new limits at once, restore them and reopen the form if the save fails.
      const payload = limitsPayload(limits);
      const rollback = patchKey(keys, k.id, { quota_usd: payload.quota_usd, ip_allowlist: payload.ip_allowlist });
      editing = null;
      notice = locale.ui("Limits saved.");
      const res = await saveLimits(k.id, payload);
      if (res.ok) { void keys.reload(); return; }
      rollback();
      notice = null;
      editing = "limits";
      error = res.error;
      return;
    }
    busy = true;
    const res = await saveRouting(k.id, s.payload());
    busy = false;
    if (res.ok) {
      notice = locale.ui("Setup saved. It applies to the next request.");
      editing = null;
      void keys.reload();
    } else {
      error = res.error;
    }
  }

  // Optimistic: the key shows as revoked and the dialog closes at once; undone if the server refuses.
  async function revoke() {
    if (!k) return;
    revoking = false;
    const id = k.id;
    onRevoked();
    const err = await revokeKey(keys, id);
    if (err) error = err;
  }
</script>

{#if !k}
  <Modal open={false} title="" {onClose}>{null}</Modal>
{:else}
  <Modal open title={k.name || locale.ui("Unnamed key")} {onClose}>
    <div class="smart-detail">
      <p class="user-muted"><code class="smart-inline-code">{k.key_prefix}••••••••</code> <StateBadge state={ks} /></p>
      {#if notice}<p class="smart-notice" role="status">{notice}</p>{/if}
      {#if error && !editing}<div class="admin-error" role="alert">{error}</div>{/if}

      <h3>{locale.ui("Savings in this period")}</h3>
      {#if !statsAvailable}
        <p class="smart-help">{locale.ui("Usage analytics is not available right now. Your balance is still accurate.")}</p>
      {:else if !stat || stat.requests === 0}
        <p class="smart-help">{locale.ui("No requests through this key in this period.")}</p>
      {:else}
        <div class="smart-mini-stats">
          <div><span>{locale.ui("Actual cost")}</span><strong>{f.usd(stat.actual_cost_usd)}</strong></div>
          <div><span>{locale.ui("Cost without Smart Routing")}</span><strong>{f.usd(stat.baseline_cost_usd)}</strong></div>
          <div><span>{locale.ui("Saved")}</span><strong>{f.usd(Math.max(0, stat.saved_usd))}</strong></div>
        </div>
        <div class="admin-table-scroll smart-tier-table">
          <table class="admin-table">
            <thead><tr><th>{locale.ui("Tier")}</th><th>{locale.ui("Model")}</th><th>{locale.ui("Requests")}</th><th>{locale.ui("Tokens")}</th><th>{locale.ui("Cost")}</th></tr></thead>
            <tbody>
              {#each rows as t (`${t.tier}-${t.model_name}`)}<tr><td>{locale.label(t.tier)}</td><td>{t.model_name}</td><td>{f.n(t.requests)}</td><td>{f.compact(t.tokens)}</td><td>{f.usd(t.cost_usd)}</td></tr>{/each}
            </tbody>
          </table>
        </div>
      {/if}

      <div class="smart-section-head">
        <h3>{locale.ui("Current setup")}</h3>
        {#if ks !== "revoked" && editing !== "setup"}<button type="button" class="admin-button admin-button-secondary" onclick={() => { notice = null; error = null; s.reset(k); editing = "setup"; }}>{locale.ui("Change setup")}</button>{/if}
      </div>
      {#if editing === "setup"}
        <LocalizedForm class="admin-form admin-modal-form" onsubmit={save}>
          {#if error}<div class="admin-error" role="alert">{error}</div>{/if}
          <SetupPicker {s} {classes} {tiers} {chatModels} name="detail" />
          <div class="admin-modal-actions">
            <button type="button" class="admin-button admin-button-secondary" onclick={() => (editing = null)}>{locale.ui("Cancel")}</button>
            <button class="admin-button" type="submit" disabled={busy}>{busy ? locale.ui("Saving...") : locale.ui("Save setup")}</button>
          </div>
        </LocalizedForm>
      {:else}
        <p>{k.smart_custom ? locale.ui("Your own models per tier") : locale.ui("Preset: {name}", { name: locale.label(k.smart_class_name ?? locale.ui("Default")) })}</p>
      {/if}

      <div class="smart-section-head">
        <h3>{locale.ui("Limits")}</h3>
        {#if ks !== "revoked" && editing !== "limits"}<button type="button" class="admin-button admin-button-secondary" onclick={() => { notice = null; error = null; limits = limitsDraftFor(k); editing = "limits"; }}>{locale.ui("Edit limits")}</button>{/if}
      </div>
      {#if editing === "limits"}
        <LocalizedForm class="admin-form admin-modal-form" onsubmit={save}>
          {#if error}<div class="admin-error" role="alert">{error}</div>{/if}
          <LimitsFields value={limits} onChange={(v) => (limits = v)} edit={k} />
          <div class="admin-modal-actions">
            <button type="button" class="admin-button admin-button-secondary" onclick={() => (editing = null)}>{locale.ui("Cancel")}</button>
            <button class="admin-button" type="submit" disabled={busy}>{busy ? locale.ui("Saving...") : locale.ui("Save limits")}</button>
          </div>
        </LocalizedForm>
      {:else}
        <dl class="smart-limits">
          <div><dt>{locale.ui("Expires")}</dt><dd>{k.expires_at ? new Date(k.expires_at).toLocaleString(locale.intlLocale) : locale.ui("Never")}</dd></div>
          <div><dt>{locale.ui("Quota used")}</dt><dd>{f.usd(k.quota_spent_usd ?? 0)} / {quotaText}</dd></div>
          <div><dt>{locale.ui("IP allowlist")}</dt><dd>{#if ips.length === 0}{locale.ui("Any IP address")}{:else}{#each ips as ip (ip)}<code class="smart-inline-code">{ip}</code>{/each}{/if}</dd></div>
        </dl>
      {/if}

      {#if ks !== "revoked"}
        <div class="admin-modal-actions">
          <button type="button" class="admin-button admin-button-danger" onclick={() => (revoking = true)}>{locale.ui("Revoke")}</button>
        </div>
      {/if}
    </div>
  </Modal>
  <ConfirmDialog open={revoking} danger {busy} title={locale.ui("Revoke this key?")}
    message={locale.ui("Tools using {name} will stop working immediately. This cannot be undone.", { name: k.name || k.key_prefix })}
    confirmLabel={locale.ui("Revoke")} onConfirm={revoke} onCancel={() => (revoking = false)} />
{/if}
