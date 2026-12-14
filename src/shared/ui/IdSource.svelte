<script lang="ts">
  // Takes the next generated id, like a second React useId() in the same component
  // (Radix Select's contentId), so generated ids keep the prototype's order.
  let { id = $bindable("") }: { id?: string } = $props();
  const next = $props.id();
  id = next;
</script>
