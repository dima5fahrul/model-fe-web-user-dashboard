<script lang="ts" module>
  export interface SourceInfo {
    source_url?: string | null;
    license?: string | null;
    author?: string | null;
  }
</script>

<script lang="ts">
  import { locale } from "../i18n/locale.svelte";

  // Only https links are rendered as links, anything else is shown as plain text.
  function safeHttps(url: string): string | null {
    try {
      const u = new URL(url);
      return u.protocol === "https:" ? u.toString() : null;
    } catch {
      return null;
    }
  }

  function linkLabel(url: string): string {
    try {
      const u = new URL(url);
      const parts = u.pathname.split("/").filter(Boolean).slice(0, 2);
      return [u.host, ...parts].join("/");
    } catch {
      return url;
    }
  }

  // Provenance line shown under an imported prompt or skill: source link,
  // license badge and author. Renders nothing when there is no provenance.
  let { item, className = "library-source" }: { item: SourceInfo; className?: string } = $props();
  const url = $derived(item.source_url ?? "");
  const href = $derived(url ? safeHttps(url) : null);
</script>

{#if url || item.license || item.author}
  <span class={className}><span class="library-source-label">{locale.ui("Source")}:</span>{" "}{#if href}<a {href} target="_blank" rel="noopener noreferrer">{linkLabel(href)}</a>{:else if url}<span>{url}</span>{/if}{#if item.license}<span class="library-license" title={locale.ui("License")}>{item.license}</span>{/if}{#if item.author}<span class="library-source-author">{locale.ui("by {name}", { name: item.author })}</span>{/if}</span>
{/if}
