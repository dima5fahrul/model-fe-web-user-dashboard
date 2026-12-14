<script lang="ts">
  import type { MeModel, MeSmartClass, MeSmartTier } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";
  import Select from "../../../shared/ui/Select.svelte";
  import { checkLimits, createSetupState, emptyLimits, LimitsFields, req, SetupPicker, type LimitsDraft } from "../../keys";
  import { createSmartKey } from "../application/smartRouting.svelte";

  // Mounted afresh for every opening (the page keys it), so each run starts on step 1 with an empty form.
  let { open, classes, tiers, chatModels, onClose, onCreated }: {
    open: boolean; classes: MeSmartClass[]; tiers: MeSmartTier[]; chatModels: MeModel[];
    onClose: () => void; onCreated: (key: string) => void;
  } = $props();
  const s = createSetupState(() => classes, () => tiers, () => chatModels);
  let step = $state(1);
  let name = $state("");
  let limits = $state.raw<LimitsDraft>(emptyLimits);
  let busy = $state(false);
  let error = $state<string | null>(null);
  const summary = $derived(tiers.map((x) => ({ id: x.id, tier: locale.label(x.name), model: s.modelFor(x.id).name })));
  const steps = $derived([locale.ui("Basic settings"), locale.ui("Model pool"), locale.ui("Usage limit")]);
  const expiryOptions = $derived([
    { value: "never", label: locale.ui("Never") }, { value: "30d", label: locale.ui("One month") },
    { value: "1d", label: locale.ui("One day") }, { value: "1h", label: locale.ui("One hour") },
  ]);
  // React's autoFocus focuses on mount without rendering an `autofocus` attribute.
  const focusOnMount = (el: HTMLElement) => { el.focus(); };

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    error = null;
    if (step === 1) { step = 2; return; }
    if (step === 2) {
      if (!s.valid) { error = locale.ui("Choose a model for every tier."); return; }
      step = 3;
      return;
    }
    const bad = checkLimits(limits);
    if (bad) { error = bad; return; }
    busy = true;
    const res = await createSmartKey(name, s.payload(), limits);
    busy = false;
    if (res.ok) onCreated(res.value);
    else error = res.error;
  }
</script>

<Modal {open} title={locale.ui("Create Smart Routing key")} {onClose}>
  <ol class="smart-stepper" aria-label={locale.ui("Steps")}>
    {#each steps as text, i (text)}
      <li class={step === i + 1 ? "active" : step > i + 1 ? "done" : ""} aria-current={step === i + 1 ? "step" : undefined}>
        <span class="smart-step-dot">{#if step > i + 1}<Icon name="check" size={12} />{:else}{i + 1}{/if}</span><span class="smart-step-label">{text}</span>
      </li>
    {/each}
  </ol>
  <LocalizedForm class="admin-form admin-modal-form smart-modal-form" onsubmit={submit}>
    {#if error}<div class="admin-error" role="alert">{error}</div>{/if}
    {#if step === 1}
      <label>{@render req(locale.ui("Key name"))}<input bind:value={name} maxlength={60} required placeholder="VS Code" {@attach focusOnMount} /></label>
      <Select label={locale.ui("Expires")} value={limits.expiry} onValueChange={(v) => (limits = { ...limits, expiry: v as LimitsDraft["expiry"] })} options={expiryOptions} />
    {/if}
    {#if step === 2}<SetupPicker {s} {classes} {tiers} {chatModels} name="wizard" hint />{/if}
    {#if step === 3}
      <div class="smart-summary">
        <strong>{locale.ui("Selected models")}</strong>
        <ul class="smart-map">
          {#each summary as x (x.id)}<li><span class="smart-tier">{x.tier}</span><span class="smart-model">{x.model || "-"}</span></li>{/each}
        </ul>
      </div>
      <LimitsFields value={limits} onChange={(v) => (limits = v)} hideExpiry />
    {/if}
    <div class="admin-modal-actions">
      <button type="button" class="admin-button admin-button-secondary" onclick={step === 1 ? onClose : () => { error = null; step -= 1; }} disabled={busy}>{step === 1 ? locale.ui("Cancel") : locale.ui("Back")}</button>
      <button class="admin-button" type="submit" disabled={busy}>{step < 3 ? locale.ui("Next") : busy ? locale.ui("Creating...") : locale.ui("Create")}</button>
    </div>
  </LocalizedForm>
</Modal>
