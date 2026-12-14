<script lang="ts">
  // Same CSS order as the prototype: shared components, Async (HomePage.css, user.css), billing,
  // usage, the keys bits, then smart.css.
  import Icon from "../../../shared/ui/Icon.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";
  import "../../../shared/ui/Select.css";
  import Async from "../../../shared/ui/Async.svelte";
  import { createBalanceEmpty, EmptyBalanceBanner } from "../../billing";
  import { createUsageRange, formatters, RangeBar, UnavailableNote } from "../../usage";
  import { createConfig, createKeys, keyState } from "../../keys";
  import { createModels } from "../../models";
  import type { MeKey, MeSmartKeyStat } from "../../../shared/domain/me";
  import { NON_CHAT } from "../../../shared/domain/smart";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { searchParam } from "../../../shared/routing/searchParam.svelte";
  import { createSmart, createSmartStats } from "../application/smartRouting.svelte";
  import AboutModal from "./AboutModal.svelte";
  import KeyDetail from "./KeyDetail.svelte";
  import StateBadge from "./StateBadge.svelte";
  import WizardModal from "./WizardModal.svelte";
  import "../../../shared/ui/styles/smart.css";

  // User side of Smart Routing, laid out like a routing console: how to call it, period stats, and one row per smart key.
  // A row opens the savings detail; the wizard creates a key with its model pool and limits.
  const f = $derived(formatters(locale.intlLocale));
  const config = createConfig();
  const smartOn = $derived(config.data?.smart_routing === true);
  const smartRes = createSmart();
  const keysRes = createKeys();
  const noBalance = createBalanceEmpty(); // a new key needs credit first
  const myModels = createModels();
  const chatModels = $derived((myModels.data ?? []).filter((m) => !NON_CHAT.test(m.external_model_id)));
  const smart = $derived(smartRes.data);
  const classes = $derived(smart?.available ? smart.classes : []);
  const tiers = $derived(smart?.available ? smart.tiers : []);
  const ready = $derived(smartOn && smart?.available === true);
  const r = createUsageRange();
  const stats = createSmartStats(() => (ready ? r.range : null));
  // Active smart keys, plus revoked ones that still carry savings in this period (they count in the totals above).
  const statFor = (id: string): MeSmartKeyStat | undefined => stats.data?.by_key.find((s) => s.key_id === id);
  const smartKeys = $derived((keysRes.data ?? []).filter((k) => k.routing_mode === "smart" && (k.status === "active" || (statFor(k.id)?.requests ?? 0) > 0)));
  const base = $derived((config.data?.gateway_base_url ?? "").replace(/\/+$/, ""));

  let about = $state(false);
  let wizard = $state(false);
  let wizardRun = $state(0); // a new wizard for every opening
  let selectedId = $state<string | null>(null);
  // The full secret lives only here, while its dialog is open; it is never stored or logged.
  let created = $state<string | null>(null);
  let copied = $state(false);
  const selected = $derived<MeKey | null>(smartKeys.find((k) => k.id === selectedId) ?? null);
  const openWizard = () => { wizardRun += 1; wizard = true; };

  // The API keys page links here to start the wizard.
  const newParam = searchParam("new");
  $effect(() => {
    if (newParam.value === "1" && ready && !noBalance.value) { openWizard(); newParam.remove(); }
  });

  let copyTimer = 0;
  $effect(() => () => window.clearTimeout(copyTimer));
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard may be blocked */ }
    copied = true;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => (copied = false), 1500);
  }

  const dateText = (v: string | null | undefined) => (v ? new Date(v).toLocaleString(locale.intlLocale) : locale.ui("Never"));
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui("Developer")}</span>
      <h1>{locale.ui("Smart Routing")}</h1>
      <p>{locale.ui("Smart Routing uses a lightweight AI model to judge each request's complexity in real time and picks the best model from your own pool. Simple asks go to light models, hard ones scale up.")}</p>
    </div>
  </header>

  <EmptyBalanceBanner />
  <Async loading={config.loading || smartRes.loading} skeleton="page" error={config.error ?? smartRes.error} onRetry={smartRes.reload}>
    {#if !ready}
      <div class="overview-panel user-empty"><p>{locale.ui("Smart Routing is not available right now. Ask your administrator.")}</p></div>
    {:else}
      <div class="smart-howto">
        <p>
          {locale.ui("How to use")}: {locale.ui("set the model to")} <code>auto</code> {locale.ui("and call")} <code>{base}/chat/completions</code> {locale.ui("with a Smart Routing key.")}
        </p>
        <button type="button" class="admin-button admin-button-secondary" onclick={() => (about = true)}>{locale.ui("About Smart Routing")}</button>
      </div>

      <RangeBar range={r.range} preset={r.preset} onPreset={r.setPreset} onCustom={r.setCustom} />
      {#if stats.data && !stats.data.available}<UnavailableNote />{/if}
      {#if stats.error}<div class="admin-error" role="alert">{stats.error} <button type="button" class="admin-button admin-button-secondary" onclick={stats.reload}>{locale.ui("Try again")}</button></div>{/if}
      <div class="overview-kpi-grid smart-kpis">
        <article class="overview-kpi-card tone-green">
          <div class="overview-kpi-top"><span class="overview-kpi-label">{locale.ui("Smart Routing service fee")}</span><span class="overview-kpi-icon"><Icon name="sparkles" size={17} /></span></div>
          <div class="overview-kpi-value">{locale.ui("Free")}</div>
          <p class="overview-kpi-note">{locale.ui("No service fee on any Smart Routing request.")}</p>
        </article>
        <article class="overview-kpi-card tone-lime">
          <div class="overview-kpi-top"><span class="overview-kpi-label">{locale.ui("Net saved in this period")}</span><span class="overview-kpi-icon"><Icon name="layers" size={17} /></span></div>
          <div class="overview-kpi-value">{stats.data?.available ? f.usd(Math.max(0, stats.data.net_saved_usd)) : "-"}</div>
          <p class="overview-kpi-note">{locale.ui("Summed across all your Smart Routing keys.")}</p>
        </article>
        <article class="overview-kpi-card tone-teal">
          <div class="overview-kpi-top"><span class="overview-kpi-label">{locale.ui("Routed requests in this period")}</span><span class="overview-kpi-icon"><Icon name="route" size={17} /></span></div>
          <div class="overview-kpi-value">{stats.data?.available ? f.n(stats.data.routed_requests) : "-"}</div>
          <p class="overview-kpi-note">{locale.ui("Requests sent through Smart Routing.")}</p>
        </article>
      </div>

      <div class="overview-panel smart-keys-panel">
        <div class="smart-keys-head">
          <h2>{locale.ui("Auto-route each request to the right tier within your model pool. Click a row for savings details.")}</h2>
          <button type="button" class="admin-button" disabled={noBalance.value} title={noBalance.value ? locale.ui("Your balance is empty. Top up to create an API key.") : undefined} onclick={openWizard}>{locale.ui("Create Smart Routing key")}</button>
        </div>
        <Async loading={keysRes.loading && !keysRes.data} skeleton="table" error={keysRes.error} onRetry={keysRes.reload} empty={smartKeys.length === 0} emptyText={locale.ui("No Smart Routing keys yet.")}>
          <div class="admin-table-scroll smart-keys-scroll">
            <table class="admin-table smart-keys-table">
              <thead>
                <tr>
                  <th>{locale.ui("Key")}</th><th>{locale.ui("Setup")}</th><th>{locale.ui("Requests")}</th><th>{locale.ui("Saved")}</th>
                  <th>{locale.ui("Quota used")}</th><th>{locale.ui("Expires")}</th><th>{locale.ui("Status")}</th>
                </tr>
              </thead>
              <tbody>
                {#each smartKeys as k (k.id)}
                  {@const st = statFor(k.id)}
                  <tr class="smart-key-row" onclick={() => (selectedId = k.id)}>
                    <td>
                      <button type="button" class="smart-key-open" onclick={(e) => { e.stopPropagation(); selectedId = k.id; }}>{k.name || locale.ui("Unnamed key")}</button>
                      <code class="user-code-inline">{k.key_prefix}••••••••</code>
                    </td>
                    <td>{k.smart_custom ? locale.ui("Your own models per tier") : locale.label(k.smart_class_name ?? locale.ui("Default"))}</td>
                    <td>{st ? f.n(st.requests) : stats.data?.available ? "0" : "-"}</td>
                    <td>{st ? f.usd(Math.max(0, st.saved_usd)) : stats.data?.available ? f.usd(0) : "-"}</td>
                    <td class="smart-nowrap">{k.quota_usd == null ? `${f.usd(k.quota_spent_usd ?? 0)} / ${locale.ui("Unlimited")}` : `${f.usd(k.quota_spent_usd ?? 0)} / ${f.usd(k.quota_usd)}`}</td>
                    <td class="smart-nowrap">{dateText(k.expires_at)}</td>
                    <td><StateBadge state={keyState(k)} /></td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </Async>
      </div>
    {/if}
  </Async>

  <AboutModal open={about} tiers={tiers.map((x) => locale.label(x.name))} onClose={() => (about = false)} noBalance={noBalance.value} onCreate={() => { about = false; openWizard(); }} />

  {#key wizardRun}
    <WizardModal open={wizard} {classes} {tiers} {chatModels} onClose={() => (wizard = false)}
      onCreated={(key) => { wizard = false; created = key; copied = false; void keysRes.reload(); }} />
  {/key}

  {#key selected?.id ?? null}
    <KeyDetail k={selected} stat={selected ? statFor(selected.id) : undefined} statsAvailable={stats.data?.available !== false} {classes} {tiers} {chatModels}
      keys={keysRes} onClose={() => (selectedId = null)} onRevoked={() => (selectedId = null)} />
  {/key}

  <Modal open={created !== null} title={locale.ui("Your new key")} onClose={() => (created = null)}>
    <p class="admin-modal-message">{locale.ui("Copy this key now. For your security it cannot be shown again.")}</p>
    <pre class="user-code">{created}</pre>
    <p class="smart-intro">{locale.ui("This is a Smart key. Set the model to {auto} in your tool, or leave the model out. Name a specific model to use it directly.", { auto: "auto" })}</p>
    <div class="admin-modal-actions">
      <button type="button" class="admin-button admin-button-secondary" onclick={() => { if (created) void copy(created); }}><Icon name={copied ? "check" : "key"} size={15} /> {copied ? locale.ui("Copied") : locale.ui("Copy key")}</button>
      <button type="button" class="admin-button" onclick={() => (created = null)}>{locale.ui("Done")}</button>
    </div>
  </Modal>
</section>
