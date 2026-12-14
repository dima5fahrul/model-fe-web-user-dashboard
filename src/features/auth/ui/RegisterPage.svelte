<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { navigate, p, route } from "../../../shared/routing/router";
  import AuthControls from "../../../shared/ui/AuthControls.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import SegmentedTabs from "../../../shared/ui/SegmentedTabs.svelte";
  import SocialAuthButtons from "../../../shared/ui/SocialAuthButtons.svelte";
  import { activateAccount, errorCode } from "../application/auth";
  import { createCompanyRegister } from "../application/companyRegister.svelte";
  import { initialRegisterTab, verifyTokenFromHash, type RegisterTab } from "../domain/auth";
  import CompanyFields from "./CompanyFields.svelte";
  import CompanyVerifyFields from "./CompanyVerifyFields.svelte";
  import AuthStory from "./AuthStory.svelte";
  import "../../../shared/ui/styles/admin.css";
  import "../../../shared/ui/styles/LoginPage.css";

  // Raw query string: sv-router's searchParams coerces numeric values, and a token must stay a string.
  const query = new URLSearchParams(window.location.search);
  let token = $state(query.get("token") ?? "");
  let password = $state("");
  let confirmPassword = $state("");
  let error = $state<string | null>(null);
  let success = $state(false);
  let activatedEmail = $state("");
  let loading = $state(false);
  let tab = $state<RegisterTab>(initialRegisterTab(query.get("type")));
  const invited = Boolean(query.get("token"));
  const verifyToken = $derived(verifyTokenFromHash(route.hash));
  const company = createCompanyRegister(() => verifyToken);
  const isCompany = $derived(verifyToken !== null || tab === "company");

  async function handleSubmit(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    error = null;
    if (password !== confirmPassword) {
      error = locale.t("auth.register.passwordMismatch");
      return;
    }
    loading = true;
    try {
      activatedEmail = await activateAccount(token, password);
      success = true;
    } catch (err) {
      error = errorCode(err, locale.t("auth.register.error"));
    } finally {
      loading = false;
    }
  }
</script>

<div class="login-page">
  <AuthStory />
  <LocalizedForm class="login-form" onsubmit={isCompany ? company.submit : handleSubmit}>
    <AuthControls />
    <h1>{verifyToken !== null ? locale.ui("Activate the company account") : isCompany ? locale.ui("Register your company") : locale.t("auth.register.title")}</h1>
    <p class="login-sub">{verifyToken !== null ? locale.ui("Set the password for the person in charge.") : isCompany ? locale.ui("We email a link to confirm the registration.") : locale.t("auth.register.subtitle")}</p>
    {#if verifyToken === null}
      <SegmentedTabs centered label={locale.ui("Account type")} value={isCompany ? "company" : "individual"} onChange={(next) => (tab = next)}
        options={[{ value: "individual", text: locale.ui("Individual") }, { value: "company", text: locale.ui("Corporate") }]} />
    {/if}
    {#if !isCompany && !invited}<p class="auth-invite-note">{locale.t("auth.register.inviteOnly")}</p>{/if}
    {#if !isCompany && error}<div class="admin-error" role="alert">{locale.feedback(error)}</div>{/if}
    {#if isCompany && company.error}<div class="admin-error" role="alert">{company.error}</div>{/if}
    {#if verifyToken !== null}
      <CompanyVerifyFields state={company} />
    {:else if isCompany}
      <CompanyFields state={company} />
    {:else if success}
      <div class="auth-success" role="status">
        <p>{locale.t("auth.register.success")} <strong>{activatedEmail}</strong></p>
        <button class="admin-button" type="button" onclick={() => navigate("/login", { state: { email: activatedEmail } })}>{locale.t("auth.register.goLogin")}</button>
      </div>
    {:else}
      <label>{locale.t("auth.register.token")}<input type="text" bind:value={token} required autocomplete="one-time-code" /></label>
      <label>{locale.t("login.password")}<input type="password" bind:value={password} required minlength={8} autocomplete="new-password" /></label>
      <label>{locale.t("auth.register.confirmPassword")}<input type="password" bind:value={confirmPassword} required minlength={8} autocomplete="new-password" /></label>
      <button class="admin-button" type="submit" disabled={loading || !token.trim()}>{loading ? locale.t("auth.register.submitting") : locale.t("auth.register.submit")}</button>
      <SocialAuthButtons />
    {/if}
    <p class="auth-switch-copy">{locale.t("auth.register.hasAccount")} <a href={p("/login")}>{locale.t("auth.login.link")}</a></p>
  </LocalizedForm>
</div>
