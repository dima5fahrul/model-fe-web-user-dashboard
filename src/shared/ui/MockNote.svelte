<script lang="ts">
  import { locale } from "../i18n/locale.svelte";
  import "./styles/HomePage.css";
  import "./styles/user.css";
</script>

<!-- Only the Playground still uses sample data; say so plainly. -->
<div class="user-mock-note" role="note">{locale.ui("Sample replies. The Playground is not connected to the gateway yet.")}</div>
