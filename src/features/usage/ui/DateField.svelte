<script lang="ts">
  // One labelled date input of RangeBar; its own component so each input gets its own generated id
  // (the prototype calls useId() once per input).
  let { label, value, min, max, invalid, onChange }: { label: string; value: string; min?: string; max?: string; invalid?: true; onChange: (v: string) => void } = $props();
  const id = $props.id();
</script>

<label for={id}><span>{label}</span><input {id} type="date" {value} {max} {min} onchange={(e) => onChange(e.currentTarget.value)} aria-invalid={invalid} /></label>
