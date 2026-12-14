<script lang="ts">
  import type { Snippet } from "svelte";
  import { locale } from "../i18n/locale.svelte";
  import SkeletonPage from "./SkeletonPage.svelte";
  import type { SkeletonKind } from "./skeleton";
  import "./styles/HomePage.css";
  import "./styles/user.css";

  // Loading, error, and empty states shared by every user page.
  let { loading, error, empty, emptyText, onRetry, skeleton = "list", children }: {
    loading: boolean; error: string | null; empty?: boolean; emptyText?: string; onRetry?: () => void; skeleton?: SkeletonKind; children?: Snippet;
  } = $props();
</script>

{#if loading}
  <SkeletonPage kind={skeleton} />
{:else if error}
  <div class="admin-error" role="alert">{error} {#if onRetry}<button type="button" class="admin-button admin-button-secondary" onclick={onRetry}>{locale.ui("Try again")}</button>{/if}</div>
{:else if empty}
  <div class="overview-panel user-empty"><p>{emptyText}</p></div>
{:else}
  {@render children?.()}
{/if}
