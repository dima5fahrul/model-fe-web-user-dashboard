<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import { topUp, type BillingSource } from "../application/billing.svelte";
  import { DEFAULT_AMOUNT, isValidTopup, presetGroups, usdFormatter, type TopupOptions } from "../domain/topup";

  let { topup, source, balance, onDone }: { topup: TopupOptions; source: BillingSource; balance: number; onDone: () => Promise<void> } = $props();

  const usd = $derived(usdFormatter(locale.intlLocale));
  const groups = $derived.by(() => {
    const presets = presetGroups(topup.min, topup.max);
    return topup.bulk
      ? [{ label: locale.ui("Regular amounts"), amounts: presets.single }, { label: locale.ui("Bulk amounts"), amounts: presets.bulk }]
      : [{ label: null, amounts: presets.single }];
  });
  // A preset amount, or "other" with a typed one.
  let choice = $state<number | "other">(DEFAULT_AMOUNT);
  let custom = $state("");
  let busy = $state(false);
  let error = $state<string | null>(null);
  let notice = $state<string | null>(null);
  const amount = $derived(choice === "other" ? Number(custom) : choice);
  const valid = $derived(isValidTopup(amount, topup.min, topup.max));

  function pick(next: number | "other"): void { choice = next; error = null; notice = null; }

  async function submit(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    error = null;
    notice = null;
    if (!valid) { error = locale.ui("Choose an amount between {min} and {max}.", { min: usd(topup.min, 2), max: usd(topup.max, 2) }); return; }
    busy = true;
    const added = amount;
    const res = await topUp(source, added);
    if (res.ok) {
      notice = locale.ui("{amount} added. Your new balance is {balance}.", { amount: usd(added, 2), balance: usd(res.value) });
      await onDone();
    } else {
      error = res.error;
    }
    busy = false;
  }

  const focus = (el: HTMLElement) => { el.focus(); };
</script>

{#snippet chip(value: number | "other", text: string)}
  <button type="button" class="billing-chip" aria-pressed={choice === value} onclick={() => pick(value)}>{text}</button>
{/snippet}

<div class="overview-panel billing-panel">
  <header>
    <h2>{locale.ui("Add credit")}</h2>
    <p>{topup.demo ? locale.ui("Demo mode: top-ups are instant and no real money is charged. Usage is still deducted from your balance.") : locale.ui("Online payment is not available yet. Contact the Modexa team to buy credit by bank transfer.")}</p>
  </header>
  {#if topup.demo}
    <LocalizedForm class="admin-form billing-form" onsubmit={submit}>
      <div class="billing-amounts">
        {#each groups as g (g.label ?? "amounts")}
          <div class="billing-group" role="group" aria-label={g.label ?? locale.ui("Amount")}>
            <span class="billing-group-label">{g.label ?? locale.ui("Amount")}</span>
            <div class="billing-chips">{#each g.amounts as a (a)}{@render chip(a, usd(a, 0))}{/each}</div>
          </div>
        {/each}
        <div class="billing-chips billing-other">{@render chip("other", locale.ui("Other amount"))}</div>
        {#if choice === "other"}
          <label>{locale.ui("Amount (USD) *")}
            <input type="number" inputmode="decimal" step="0.01" min={topup.min} max={topup.max} required {@attach focus} value={custom} oninput={(e) => (custom = e.currentTarget.value)}
              placeholder={locale.ui("{min} to {max}", { min: usd(topup.min, 0), max: usd(topup.max, 0) })} />
          </label>
        {/if}
      </div>
      <aside class="billing-summary">
        <dl>
          <div><dt>{locale.ui("Amount added")}</dt><dd class="billing-summary-amount">{valid ? usd(amount, 2) : "-"}</dd></div>
          <div><dt>{locale.ui("Current balance")}</dt><dd>{usd(balance)}</dd></div>
          <div class="billing-summary-after"><dt>{locale.ui("Balance after top-up")}</dt><dd>{valid ? usd(balance + amount) : "-"}</dd></div>
        </dl>
        {#if error}<div class="admin-error" role="alert">{error}</div>{/if}
        {#if notice}<p class="billing-done" role="status"><Icon name="check" size={14} /> {notice}</p>{/if}
        <button class="admin-button" type="submit" disabled={busy || topup.disabled}>{busy ? locale.ui("Processing...") : locale.ui("Confirm top up")}</button>
      </aside>
    </LocalizedForm>
  {/if}
</div>
