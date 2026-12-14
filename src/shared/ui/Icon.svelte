<script lang="ts">
  import { shapes, type IconName } from "./icons";

  let { name, size = 18, className }: { name: IconName; size?: number; className?: string } = $props();
</script>

<svg
  class={className}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.7"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>{@html shapes[name]}</svg>
