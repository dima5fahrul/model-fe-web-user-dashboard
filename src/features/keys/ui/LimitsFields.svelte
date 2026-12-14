<script lang="ts">
  import { untrack } from "svelte";
  import type { MeKey } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import IdSource from "../../../shared/ui/IdSource.svelte";
  import Select from "../../../shared/ui/Select.svelte";
  import { createModelList } from "../application/keys.svelte";
  import type { LimitsDraft } from "../domain/limits";
  import LimitRow from "./LimitRow.svelte";
  import ModelChecklist from "./ModelChecklist.svelte";
  import "../../../shared/ui/styles/smart.css";

  // modelsPath: whose models the key may be limited to (a company key uses the company's list; default: the user's).
  let { value, onChange, edit, hideExpiry, modelsPath }: {
    value: LimitsDraft; onChange: (v: LimitsDraft) => void; edit?: MeKey; hideExpiry?: boolean; modelsPath?: string;
  } = $props();
  const uid = $props.id();
  // React writes a textarea's first value as its text content (the default value) and never updates it.
  const initialText = (el: HTMLTextAreaElement) => { el.textContent = untrack(() => value.ips); };
  // Filled by IdSource (first in the markup): the second generated id, like the prototype's second useId().
  let ipId = $state("");
  const modelList = createModelList(() => modelsPath);
  const models = $derived(modelList.data ?? []);
  const set = (patch: Partial<LimitsDraft>) => onChange({ ...value, ...patch });
  const current = $derived(edit?.expires_at ? new Date(edit.expires_at).toLocaleString(locale.intlLocale) : locale.ui("Never"));
  const expiryOptions = $derived([
    ...(edit ? [{ value: "keep", label: locale.ui("Keep current ({date})", { date: current }) }] : []),
    { value: "never", label: locale.ui("Never") },
    { value: "30d", label: locale.ui("One month") },
    { value: "1d", label: locale.ui("One day") },
    { value: "1h", label: locale.ui("One hour") },
  ]);
</script>

<IdSource bind:id={ipId} />

{#snippet numberInput(id: string, v: string, key: "quota" | "rpm" | "tpm" | "thr", props: { step?: string; min: string; max?: string; placeholder: string; label: string })}
  <input {id} aria-label={props.label} type="number" inputmode={key === "quota" ? "decimal" : "numeric"} step={props.step ?? "1"} min={props.min} max={props.max}
    value={v} required placeholder={props.placeholder} oninput={(e) => set({ [key]: e.currentTarget.value } as Partial<LimitsDraft>)} />
{/snippet}

{#if !hideExpiry}
  <Select label={locale.ui("Expires")} value={value.expiry} onValueChange={(v) => set({ expiry: v as LimitsDraft["expiry"] })} options={expiryOptions} />
{/if}
{#if !hideExpiry && edit && value.expiry !== "keep"}<p class="smart-help">{locale.ui("The new expiry is counted from now.")}</p>{/if}

<div class="limit-master">
  <span id={`${uid}-master`} class="limit-row-title">{locale.ui("Enable limits")}</span>
  <button type="button" role="switch" class="admin-switch" aria-checked={value.limitsOn} aria-labelledby={`${uid}-master`} onclick={() => set({ limitsOn: !value.limitsOn })}></button>
</div>
{#if value.limitsOn}
  <LimitRow id={`${uid}-q`} title={locale.ui("Credit limit")} on={value.quotaOn} onToggle={() => set({ quotaOn: !value.quotaOn })}
    help={locale.ui("The most this key may spend, in USD. Each request is deducted from it and the key stops when it is used up.")}>
    {@render numberInput(`${uid}-qi`, value.quota, "quota", { step: "any", min: "0.0001", placeholder: "10", label: locale.ui("Credit limit") })}
  </LimitRow>
  <LimitRow id={`${uid}-r`} title={locale.ui("RPM limit")} on={value.rpmOn} onToggle={() => set({ rpmOn: !value.rpmOn })}
    help={locale.ui("Most requests this key may send per minute.")}>
    {@render numberInput(`${uid}-ri`, value.rpm, "rpm", { min: "1", max: "100000", placeholder: "60", label: locale.ui("RPM limit") })}
  </LimitRow>
  <LimitRow id={`${uid}-h`} title={locale.ui("Credit threshold (%)")} on={value.quotaOn && value.thrOn} onToggle={() => { if (value.quotaOn) set({ thrOn: !value.thrOn }); }}
    help={value.quotaOn ? locale.ui("Responses carry an X-Modexa-Credit-Warning header once the key has used this share of its credit limit. Requests keep working.") : locale.ui("Turn on the credit limit first.")}>
    {@render numberInput(`${uid}-hi`, value.thr, "thr", { min: "1", max: "100", placeholder: "80", label: locale.ui("Credit threshold (%)") })}
  </LimitRow>
  <LimitRow id={`${uid}-t`} title={locale.ui("TPM limit")} on={value.tpmOn} onToggle={() => set({ tpmOn: !value.tpmOn })}
    help={locale.ui("Most tokens (input and output) this key may use per minute.")}>
    {@render numberInput(`${uid}-ti`, value.tpm, "tpm", { min: "1", max: "100000000", placeholder: "100000", label: locale.ui("TPM limit") })}
  </LimitRow>
  <LimitRow id={`${uid}-m`} title={locale.ui("Supported models")} on={value.modelsOn} onToggle={() => set({ modelsOn: !value.modelsOn })}
    help={locale.ui("Pick the models this key may call. Leave it off to allow every model you can use.")}>
    <ModelChecklist {models} selected={value.models} onChange={(next) => set({ models: next })} />
  </LimitRow>

  <div class="smart-field">
    <label for={ipId}>{locale.ui("IP allowlist (CIDR supported)")}</label>
    <textarea id={ipId} rows={3} value={value.ips} oninput={(e) => set({ ips: e.currentTarget.value })} placeholder={"203.0.113.5\n203.0.113.0/24"} spellcheck={false} {@attach initialText}></textarea>
    <p class="smart-help">{locale.ui("One entry per line. Leave empty to allow any IP address. Do not over-trust this feature, IP addresses can be spoofed. Prefer a gateway such as nginx or a CDN.")}</p>
  </div>
{/if}
