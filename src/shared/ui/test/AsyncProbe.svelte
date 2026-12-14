<script lang="ts">
  import Async from "../Async.svelte";
  let { loading, error, onRetry }: { loading: boolean; error: string | null; onRetry?: () => void } = $props();
</script>

<Async {loading} {error} {onRetry}><p>Content</p></Async>
