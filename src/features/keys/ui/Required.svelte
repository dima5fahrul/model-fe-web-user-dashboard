<script lang="ts" module>
  // A label text with the required mark (P:SmartKeyBits req): {@render req(text)}.
  export { req };
</script>

{#snippet req(text: string)}<span>{text} <span class="admin-required" aria-hidden="true">*</span></span>{/snippet}
