<script lang="ts">
  // Same CSS order as the prototype: the balance banner, then smart.css. The prototype's page does not
  // import user.css (where its chat styles live) and renders unstyled when opened directly; here it is
  // imported so a direct visit looks like arriving from another page.
  import { tick } from "svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import type { IconName } from "../../../shared/ui/icons";
  import { createConfig } from "../../keys";
  import { createModels } from "../../models";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { NON_CHAT } from "../../../shared/domain/smart";
  import { EmptyBalanceBanner } from "../../billing";
  import { createChat, createProfile } from "../application/chat.svelte";
  import { AUTO, defaultModel } from "../domain/chat";
  import "../../../shared/ui/styles/user.css";
  import "../../../shared/ui/styles/smart.css";

  const { ui, feedback, label } = locale;
  const config = createConfig();
  const models = createModels();
  const profile = createProfile();
  const chat = createChat();
  const smartOn = $derived(config.data?.smart_routing === true);
  const list = $derived((models.data ?? []).filter((m) => !NON_CHAT.test(m.external_model_id)));
  let picked = $state("");
  const model = $derived(defaultModel(picked, smartOn, list[0]?.external_model_id));
  let text = $state("");
  let endEl = $state<HTMLDivElement | null>(null);
  let areaEl = $state<HTMLTextAreaElement | null>(null);
  const starters = $derived<{ icon: IconName; title: string; note: string }[]>([
    { icon: "fileText", title: ui("Find the right words"), note: ui("Emails, content & everything in between") },
    { icon: "sparkles", title: ui("Make room for ideas"), note: ui("A fresh perspective on your next project") },
    { icon: "command", title: ui("Build something better"), note: ui("Code, debug & work through a problem") },
    { icon: "network", title: ui("Bridge the language gap"), note: ui("Translate naturally, in any language") },
  ]);

  // Leaving the page stops the reply in flight.
  $effect(() => () => chat.abort());

  $effect(() => { void chat.thread; endEl?.scrollIntoView({ block: "end" }); });

  // Grow the box with its content, up to a cap.
  $effect(() => {
    void text;
    if (!areaEl) return;
    areaEl.style.height = "auto";
    areaEl.style.height = `${Math.min(areaEl.scrollHeight, 200)}px`;
  });

  function send(e?: Event) {
    e?.preventDefault();
    const msg = text.trim();
    if (!msg || chat.busy || !model) return;
    text = "";
    void chat.send(model, msg);
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) send(e);
  }

  async function start(title: string) {
    text = title;
    await tick();
    areaEl?.focus();
  }
</script>

<section class="admin-page user-chat">
  <EmptyBalanceBanner />
  <div class={`user-chat-body${chat.thread.length ? " has-thread" : ""}`}>
    {#if chat.thread.length === 0}
      <div class="user-chat-empty">
        <span class="user-chat-mark" aria-hidden="true"><Icon name="sparkles" size={26} /></span>
        <span class="overview-eyebrow">{ui("A little help. A lot of possibility.")}</span>
        <h1>{ui("What's on your mind?")}</h1>
        <p>{ui("Your favorite AI models, all in one place.")}</p>
        <div class="user-starters">
          {#each starters as s (s.title)}
            <button type="button" class="user-starter" onclick={() => start(s.title)}>
              <span class="overview-kpi-icon"><Icon name={s.icon} size={17} /></span>
              <span><strong>{s.title}</strong><small>{s.note}</small></span>
            </button>
          {/each}
        </div>
      </div>
    {:else}
      <div class="user-thread" aria-live="polite">
        {#each chat.thread as m, i (i)}
          <div class={`user-msg ${m.role}`}>
            <span class="user-msg-avatar" aria-hidden="true">{m.role === "user" ? (profile.data?.name ?? "?").charAt(0) : "M"}</span>
            <div class="user-msg-main">
              <div class="user-bubble">{m.text}</div>
              {#if m.routed}<small class="user-routed">{ui("Answered by {model} (tier {tier})", { model: m.routed.model, tier: label(m.routed.tier) })}</small>{/if}
            </div>
          </div>
        {/each}
        <div bind:this={endEl}></div>
      </div>
    {/if}
  </div>

  {#if chat.error}<div class="admin-error user-chat-error" role="alert">{feedback(chat.error)}</div>{/if}
  <form class="user-composer-box" onsubmit={send}>
    <textarea bind:this={areaEl} bind:value={text} onkeydown={onKey} rows={1} aria-label={ui("Message")} placeholder={ui("Ask anything, or start with an idea...")}></textarea>
    <div class="user-composer-bar">
      <label class="user-composer-model">
        <Icon name="layers" size={15} />
        <select value={model} onchange={(e) => (picked = e.currentTarget.value)} aria-label={ui("Model")}>
          {#if smartOn}<option value={AUTO}>{ui("Auto (smart)")}</option>{/if}
          {#each list as m (m.id)}<option value={m.external_model_id}>{m.display_name}</option>{/each}
        </select>
      </label>
      <button class="user-send" type="submit" disabled={!text.trim() || chat.busy || !model} aria-label={ui("Send")} title={ui("Send")}>
        <Icon name="arrowUpRight" size={18} />
      </button>
    </div>
  </form>
  <p class="user-note user-chat-note">{ui("Your conversations are only visible to you.")}</p>
</section>
