<script lang="ts">
  import { locale } from "../i18n/locale.svelte";
  import { theme } from "../theme/theme.svelte";
  import Icon from "./Icon.svelte";

  const themeLabel = $derived(locale.t(theme.value === "dark" ? "nav.theme.light" : "nav.theme.dark"));
</script>

<div class="login-controls">
  <div class="login-lang-toggle" role="group" aria-label={locale.t("nav.language")}>
    <button type="button" class={locale.lang === "id" ? "active" : ""} aria-pressed={locale.lang === "id"} onclick={() => locale.setLang("id")}>ID</button>
    <button type="button" class={locale.lang === "en" ? "active" : ""} aria-pressed={locale.lang === "en"} onclick={() => locale.setLang("en")}>EN</button>
  </div>
  <button
    type="button"
    class="login-theme-toggle"
    onclick={() => theme.set(theme.value === "dark" ? "light" : "dark")}
    aria-label={themeLabel}
    title={themeLabel}
  >
    <Icon name={theme.value === "dark" ? "sun" : "moon"} size={18} />
  </button>
</div>
