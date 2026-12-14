<script lang="ts">
  import Modal from "../Modal.svelte";
  let { open, onClose }: { open: boolean; onClose: () => void } = $props();
</script>

<Modal {open} title="Edit" {onClose}><p>Body</p></Modal>
