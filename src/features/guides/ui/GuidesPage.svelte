<script lang="ts">
  // Same CSS order as the prototype: SearchMultiSelect, Async (HomePage.css, user.css), then smart.css.
  import Icon from "../../../shared/ui/Icon.svelte";
  import SearchMultiSelect, { type MultiOption } from "../../../shared/ui/SearchMultiSelect.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { createConfig } from "../../keys";
  import { createModels } from "../../models";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { p } from "../../../shared/routing/router";
  import { claudeSnippet, guideSnippet, type GuideTab } from "../domain/guide";
  import "../../../shared/ui/styles/smart.css";

  const ui = locale.ui;
  const cfg = createConfig();
  const models = createModels();
  let tab = $state<GuideTab>("ide");
  let picked = $state("");
  let copied = $state(false);
  const list = $derived(models.data ?? []);
  const smartOn = $derived(cfg.data?.smart_routing === true);
  const model = $derived(picked || list[0]?.external_model_id || "");
  const baseUrl = $derived(cfg.data?.gateway_base_url ?? "");
  const snippet = $derived(guideSnippet(baseUrl, model));
  const claude = $derived(claudeSnippet(baseUrl, model));
  const loading = $derived(cfg.loading || models.loading);
  const error = $derived(cfg.error || models.error);
  const retry = () => { void cfg.reload(); void models.reload(); };

  // Searchable by display name or model id.
  const modelOptions = $derived<MultiOption[]>([
    ...(smartOn ? [{ value: "auto", label: ui("auto (Smart key)") }] : []),
    ...list.map((m) => ({ value: m.external_model_id, label: m.display_name, hint: m.external_model_id })),
  ]);

  let copyTimer = 0;
  $effect(() => () => window.clearTimeout(copyTimer));
  async function copyText(text: string) {
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard may be blocked */ }
    copied = true;
    copyTimer = window.setTimeout(() => (copied = false), 1500);
  }

  const tabs = $derived<{ id: GuideTab; label: string }[]>([
    { id: "ide", label: ui("Other IDE") },
    { id: "vscode", label: "VS Code" },
    { id: "claude", label: "Claude Code" },
  ]);
  const smartText = $derived(ui("Smart Routing: with a Smart key, set the model to {auto} (or leave it out) and Modexa picks the model for each request from the models you can use. Create a Smart key on the API keys page. The answer's response headers X-Modexa-Routed-Model and X-Modexa-Routed-Tier tell you which model was used.", { auto: "auto" }));
</script>

{#snippet modelPicker()}
  {#if list.length === 0}<p class="user-note">{ui("No models are available to you yet. Ask your workspace admin.")}</p>{:else}
    <div class="user-model-select">
      <span>{ui("Model")}</span>
      <SearchMultiSelect single label={ui("Model")} placeholder={ui("Choose a model")} options={modelOptions} selected={model ? [model] : []} onChange={(v) => (picked = v[0] ?? "")} />
    </div>
  {/if}
{/snippet}

{#snippet copyButton(text: string)}
  <button type="button" class="admin-button" onclick={() => copyText(text)}><Icon name={copied ? "check" : "key"} size={15} /> {copied ? ui("Copied") : ui("Copy")}</button>
{/snippet}

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{ui("Developer")}</span>
      <h1>{ui("Integration guides")}</h1>
      <p>{ui("From your workspace to your everyday tools.")}</p>
    </div>
  </header>

  <div class="user-tabs" role="tablist">
    {#each tabs as t (t.id)}
      <button type="button" role="tab" aria-selected={tab === t.id} class={tab === t.id ? "active" : ""} onclick={() => (tab = t.id)}>{t.label}</button>
    {/each}
  </div>

  {#if tab === "claude"}
    <Async {loading} {error} onRetry={retry}>
      <div class="overview-panel">
        <div class="overview-panel-heading"><h2>{ui("Connect Claude Code")}</h2></div>
        <p class="user-note">{ui("Set these environment variables, then start Claude Code. The gateway speaks Anthropic's Messages API (/v1/messages) including tool use.")}</p>
        {@render modelPicker()}
        {#if smartOn}<p class="smart-intro">{smartText}</p>{/if}
        <pre class="user-code">{claude}</pre>
        {@render copyButton(claude)}
        <p class="user-note">{ui("Claude Code uses its own model names for background tasks, so all model variables above must point to a model on this gateway. Claude Code may warn that it does not recognize the model name; that is only a warning.")}</p>
        <p class="user-note">{ui("Best effort: Claude Code is built for Claude models. With non-Claude models behind the gateway, tool use and long sessions depend on how well that model follows tool calls.")}</p>
        <p class="user-note">{ui("Use a key from the API keys page.")} <a href={p("/me/keys")}>{ui("API keys")}</a></p>
      </div>
    </Async>
  {:else}
    <Async {loading} {error} onRetry={retry}>
      <div class="overview-panel">
        <div class="overview-panel-heading"><h2>{tab === "vscode" ? ui("Connect VS Code") : ui("Connect another OpenAI-compatible tool")}</h2></div>
        <p class="user-note">
          {tab === "vscode"
            ? ui("In an extension that supports an OpenAI-compatible provider (Continue, Cline, Roo Code), choose that provider and enter these values.")
            : ui("Any tool that speaks the OpenAI chat completions protocol can point at these values directly.")}
        </p>
        {@render modelPicker()}
        {#if smartOn}<p class="smart-intro">{smartText}</p>{/if}
        <pre class="user-code">{snippet}</pre>
        {@render copyButton(snippet)}
        <p class="user-note">{ui("Use a key from the API keys page.")} <a href={p("/me/keys")}>{ui("API keys")}</a></p>
        <p class="user-note">{ui("Chat, streaming and tool calling work.")}</p>
      </div>
    </Async>
  {/if}
  <p class="user-note">{ui("Keep these values private. Activity appears in My usage once a request completes.")}</p>
</section>
