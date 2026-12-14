<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { navigate } from "../../../shared/routing/router";
  import type { CompanyRegister } from "../application/companyRegister.svelte";

  let { state }: { state: CompanyRegister } = $props();
</script>

{#if state.activated}
  <div class="auth-success" role="status">
    <p>{locale.ui("The company account is active. Sign in as {email}.", { email: state.activated })}</p>
    <button class="admin-button" type="button" onclick={() => navigate("/login", { state: { email: state.activated } })}>{locale.ui("Sign in")}</button>
  </div>
{:else}
  <label>{locale.ui("Password")} *<input type="password" bind:value={state.password} required minlength={8} maxlength={72} autocomplete="new-password" /></label>
  <label>{locale.ui("Confirm password")} *<input type="password" bind:value={state.confirm} required minlength={8} maxlength={72} autocomplete="new-password" /></label>
  <button class="admin-button" type="submit" disabled={state.busy}>{state.busy ? locale.ui("Activating...") : locale.ui("Activate account")}</button>
{/if}
