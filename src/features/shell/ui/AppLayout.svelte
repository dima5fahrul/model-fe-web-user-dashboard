<script lang="ts">
  // Portal shell, the user branch of P:layout/AppLayout.tsx: sidebar (menu, profile chip, back to
  // admin, log out), topbar (breadcrumb, language, theme), page area and footer.
  import type { Snippet } from "svelte";
  import modexaLogoDark from "../../../assets/modexa-ai-logo-dark.svg";
  import modexaLogoLight from "../../../assets/modexa-ai-logo.svg";
  import modexaMark from "../../../assets/modexa-ai-mark.svg";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { route } from "../../../shared/routing/router";
  import { theme } from "../../../shared/theme/theme.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import {
    adminPanelUrl,
    createShellData,
    loadCollapsed,
    reloadWhenSessionChangesElsewhere,
    saveCollapsed,
    signOut,
  } from "../application/shell.svelte";
  import { pageLabelFor, userNavFor } from "../navigation";
  import { trapMenuFocus } from "./menuFocus";
  import NavLink from "./NavLink.svelte";
  import "./AppLayout.css";

  let { children }: { children: Snippet } = $props();

  const { t, ui } = locale;
  let menuOpen = $state(false);
  let collapsed = $state(loadCollapsed());
  let sidebar = $state<HTMLElement>();
  let menuButton = $state<HTMLButtonElement>();
  let mainContent = $state<HTMLElement>();

  const shell = createShellData();
  const profile = $derived(shell.profile.data);
  const nav = $derived(userNavFor(profile, shell.config.data, adminPanelUrl()));
  const pageName = $derived(ui(pageLabelFor(nav, route.pathname)));
  const year = new Date().getFullYear();

  $effect(() => saveCollapsed(collapsed));
  $effect(() => reloadWhenSessionChangesElsewhere());

  // Every navigation closes the mobile menu and moves focus to the page.
  $effect(() => {
    void route.pathname;
    menuOpen = false;
    mainContent?.focus({ preventScroll: true });
  });

  $effect(() => {
    if (!menuOpen || !sidebar) return;
    return trapMenuFocus(sidebar, () => (menuOpen = false), () => menuButton?.focus());
  });

  const closeMenu = () => (menuOpen = false);
</script>

<div class="app-layout{collapsed ? ' sidebar-is-collapsed' : ''}">
  <a class="app-skip-link" href="#main-content">{t("a11y.skip")}</a>
  {#if menuOpen}
    <button type="button" class="app-sidebar-backdrop" aria-label={t("nav.menu.close")} onclick={closeMenu}></button>
  {/if}

  <aside bind:this={sidebar} id="app-sidebar" class="app-sidebar{collapsed ? ' collapsed' : ''}{menuOpen ? ' open' : ''}">
    <div class="app-brand">
      <img class="app-brand-logo" src={theme.value === "dark" ? modexaLogoDark : modexaLogoLight} alt="Modexa AI" width={292} height={56} decoding="async" fetchpriority="high" />
      <img class="app-brand-mark" src={modexaMark} alt="" aria-hidden="true" width={48} height={48} loading="lazy" decoding="async" />
      <button
        type="button"
        class="app-brand-collapse"
        onclick={() => (collapsed = !collapsed)}
        aria-label={t(collapsed ? "nav.sidebar.expand" : "nav.sidebar.collapse")}
        aria-expanded={!collapsed}
        title={t(collapsed ? "nav.sidebar.expand" : "nav.sidebar.collapse")}
      >
        <Icon name={collapsed ? "expand" : "collapse"} size={17} />
      </button>
      <button type="button" class="app-sidebar-close" onclick={closeMenu} aria-label={t("nav.menu.close")}>
        <Icon name="close" size={19} />
      </button>
    </div>

    <nav class="app-nav" aria-label={t("nav.primary")}>
      <section class="app-nav-section">
        <NavLink to="/me/chat" title={collapsed ? ui("New conversation") : undefined} onclick={closeMenu} class={() => "app-nav-link"}>
          <Icon name="sparkles" />
          <span class="app-nav-label">{ui("New conversation")}</span>
        </NavLink>
      </section>
      {#each nav.groups as group (group.title)}
        <section class="app-nav-section">
          <h2 class="app-nav-heading">{ui(group.title)}</h2>
          {#each group.items as item (item.to)}
            <NavLink
              to={item.to}
              end={item.end}
              title={collapsed ? ui(item.label) : undefined}
              onclick={closeMenu}
              class={({ isActive }) => `app-nav-link${isActive ? " active" : ""}`}
            >
              <Icon name={item.icon} />
              <span class="app-nav-label">{ui(item.label)}</span>
            </NavLink>
          {/each}
        </section>
      {/each}
    </nav>

    <div class="app-sidebar-footer">
      <NavLink to="/me/profile" class="app-user-chip" onclick={closeMenu} title={ui("Profile")}>
        <b aria-hidden="true">{(profile?.name ?? "?").charAt(0)}</b>
        <span>{profile?.name ?? ""}<small>{ui(nav.role)}</small></span>
      </NavLink>
      {#if nav.adminLink}
        <a href={nav.adminLink} class="app-collapse-toggle" title={collapsed ? ui("Back to admin") : undefined}>
          <Icon name="settings" size={17} />
          <span class="app-nav-label">{ui("Back to admin")}</span>
        </a>
      {/if}
      <button class="app-logout-button" title={collapsed ? t("nav.logout") : undefined} onclick={signOut}>
        <Icon name="logout" size={17} />
        <span class="app-nav-label">{t("nav.logout")}</span>
      </button>
    </div>
  </aside>

  <div class="app-main">
    <header class="app-topbar">
      <div class="app-topbar-leading">
        <button
          type="button"
          bind:this={menuButton}
          class="app-menu-toggle"
          onclick={() => (menuOpen = true)}
          aria-label={t("nav.menu.open")}
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
        >
          <Icon name="menu" size={19} />
        </button>
        <nav class="app-breadcrumb" aria-label={t("nav.breadcrumb")}>
          <span>{t("nav.workspace")}</span>
          <Icon name="chevronRight" size={14} />
          <strong>{pageName}</strong>
        </nav>
      </div>
      <div class="app-topbar-actions">
        <div class="app-lang-toggle" role="group" aria-label={t("nav.language")}>
          <button type="button" class={locale.lang === "id" ? "app-lang-option active" : "app-lang-option"} aria-pressed={locale.lang === "id"} onclick={() => locale.setLang("id")}>ID</button>
          <button type="button" class={locale.lang === "en" ? "app-lang-option active" : "app-lang-option"} aria-pressed={locale.lang === "en"} onclick={() => locale.setLang("en")}>EN</button>
        </div>
        <button
          type="button"
          class="app-theme-toggle"
          onclick={() => theme.set(theme.value === "dark" ? "light" : "dark")}
          aria-label={t(theme.value === "dark" ? "nav.theme.light" : "nav.theme.dark")}
          title={theme.value === "dark" ? t("nav.theme.light") : t("nav.theme.dark")}
        >
          <Icon name={theme.value === "dark" ? "sun" : "moon"} size={18} />
        </button>
      </div>
    </header>
    <main bind:this={mainContent} id="main-content" class="app-content" tabindex="-1">
      {@render children()}
    </main>
    <footer class="app-footer">
      <span>© {year} Modexa AI. {ui("A Linkit product.")}</span>
      <nav class="app-footer-links" aria-label={ui("Footer")}>
        <NavLink to="/me/guides">{ui("Integration guides")}</NavLink>
        <NavLink to="/me/models">{ui("Models & pricing")}</NavLink>
        <NavLink to="/me/usage">{ui("Usage & Logs")}</NavLink>
      </nav>
    </footer>
  </div>
</div>
