<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import modexaDarkLogo from "../../../assets/modexa-ai-logo-dark.svg";
</script>

<section class="login-story" aria-label={locale.t("login.brand.eyebrow")}>
  <div class="login-story-glow" aria-hidden="true"></div>
  <div class="login-story-top">
    <img src={modexaDarkLogo} alt="Modexa AI" width={292} height={56} decoding="async" fetchpriority="high" />
    <span class="login-story-label"><span></span>{locale.t("login.brand.platform")}</span>
  </div>
  <div class="login-story-copy">
    <h2>{locale.t("login.brand.title")}</h2>
    <p>{locale.t("login.brand.description")}</p>
  </div>
</section>
