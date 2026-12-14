<script lang="ts" generics="T extends string">
  import "./SegmentedTabs.css";

  // A small switch between a few views, used by the register page and the company pages.
  let { label, value, options, onChange, centered }: {
    label: string; value: T; options: { value: T; text: string }[]; onChange: (next: T) => void; centered?: boolean;
  } = $props();
</script>

<div class={`seg-tabs${centered ? " is-centered" : ""}`} role="group" aria-label={label}>
  {#each options as o (o.value)}<button type="button" aria-pressed={value === o.value} onclick={() => onChange(o.value)}>{o.text}</button>{/each}
</div>
