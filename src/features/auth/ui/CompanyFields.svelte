<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import type { CompanyRegister } from "../application/companyRegister.svelte";

  let { state }: { state: CompanyRegister } = $props();
</script>

{#if state.sentTo}
  <div class="auth-success" role="status">
    <p>{locale.ui("Check the inbox of {email} for the confirmation link. It expires in 24 hours.", { email: state.sentTo })}</p>
    <button class="admin-button admin-button-secondary" type="button" onclick={() => (state.sentTo = null)}>{locale.ui("Edit the form")}</button>
  </div>
{:else}
  <label>{locale.ui("Work email")} *<input type="email" bind:value={state.form.email} required maxlength={254} autocomplete="email" /></label>
  <label>{locale.ui("Company name")} *<input bind:value={state.form.company_name} required minlength={2} maxlength={120} autocomplete="organization" /></label>
  <label>{locale.ui("Company address")} *<input bind:value={state.form.address} required minlength={10} maxlength={300} autocomplete="street-address" /></label>
  <label>{locale.ui("Person in charge")} *<input bind:value={state.form.pic_name} required minlength={2} maxlength={80} autocomplete="name" /></label>
  <label>{locale.ui("Phone of the person in charge")} *<input type="tel" bind:value={state.form.pic_phone} required maxlength={20} autocomplete="tel" placeholder="+62 812 3456 7890" /></label>
  <button class="admin-button" type="submit" disabled={state.busy}>{state.busy ? locale.ui("Sending...") : locale.ui("Send confirmation link")}</button>
{/if}
