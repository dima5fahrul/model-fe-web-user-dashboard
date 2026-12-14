<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { navigate, p, route } from "../../../shared/routing/router";
  import AuthControls from "../../../shared/ui/AuthControls.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import SocialAuthButtons from "../../../shared/ui/SocialAuthButtons.svelte";
  import { errorCode, signIn } from "../application/auth";
  import AuthStory from "./AuthStory.svelte";
  import "../../../shared/ui/styles/admin.css";
  import "../../../shared/ui/styles/LoginPage.css";

  // The register page hands over the activated email through the history state.
  let email = $state((route.state as { email?: string } | null)?.email ?? "");
  let password = $state("");
  let error = $state<string | null>(null);
  let remember = $state(true);
  let loading = $state(false);

  async function handleSubmit(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    error = null;
    loading = true;
    try {
      await signIn(email, password, remember);
      navigate("/me");
    } catch (err) {
      error = errorCode(err, locale.t("login.error.generic"));
    } finally {
      loading = false;
    }
  }
</script>

<div class="login-page">
  <AuthStory />
  <LocalizedForm class="login-form" onsubmit={handleSubmit}>
    <AuthControls />
    <h1>{locale.t("login.title")}</h1>
    <p class="login-sub">{locale.t("login.subtitle")}</p>
    {#if error}<div class="admin-error" role="alert">{locale.feedback(error)}</div>{/if}
    <label>{locale.t("login.email")}<input type="email" autocomplete="username" name="email" bind:value={email} required {@attach (el) => el.focus()} /></label>
    <label>{locale.t("login.password")}<input type="password" autocomplete="current-password" name="password" bind:value={password} required /></label>
    <label class="login-remember"><input type="checkbox" bind:checked={remember} />{locale.t("login.remember")}</label>
    <button class="admin-button" type="submit" disabled={loading}>{loading ? locale.t("login.submitting") : locale.t("login.submit")}</button>
    <SocialAuthButtons />
    <p class="auth-switch-copy">{locale.t("auth.login.noAccount")} <a href={p("/register")}>{locale.t("auth.register.link")}</a></p>
  </LocalizedForm>
</div>
