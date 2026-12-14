<script lang="ts">
  import Modal from "../Modal.svelte";
  import Select from "../Select.svelte";
</script>

<Modal open title="Edit" onClose={() => {}}>
  <Select aria-label="Pick" value="a" onValueChange={() => {}} options={[{ value: "a", label: "Alpha" }]} />
</Modal>
