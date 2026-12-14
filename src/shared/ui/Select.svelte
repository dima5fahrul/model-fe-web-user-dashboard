<script lang="ts" module>
  export type SelectOption = { value: string; label: string; disabled?: boolean };
</script>

<script lang="ts">
  import { tick } from "svelte";
  import type { AriaAttributes } from "svelte/elements";
  import { locale } from "../i18n/locale.svelte";
  import Icon from "./Icon.svelte";
  import { getPortalContainer } from "./portal";
  import { hideOthers } from "./hideOthers";
  import IdSource from "./IdSource.svelte";
  import { lockScroll } from "./scrollLock";
  import { placePopper, unplacedStyle } from "./selectPopper";
  import "./Select.css";

  type Props = AriaAttributes & {
    value: string;
    onValueChange: (value: string) => void;
    options: SelectOption[];
    label?: string;
    id?: string;
    name?: string;
    required?: boolean;
    disabled?: boolean;
  };

  // Hand-rolled copy of the Radix Select the prototype uses: same DOM (roles, aria-*, data-state,
  // data-highlighted, data-placeholder, data-disabled, popper wrapper and CSS variables), so
  // Select.css applies unchanged. API values stay separate from translated labels.
  let { value, onValueChange, options, label, id, name, required, disabled, ...aria }: Props = $props();

  const getContainer = getPortalContainer();
  const uid = $props.id();
  const triggerId = $derived(id ?? uid);
  const errorId = $derived(`${triggerId}-error`);
  const emptyOption = `${uid}-empty`;
  // Filled by IdSource (first in the markup) so the id comes right after the trigger's.
  let contentUid = $state("");
  const contentId = $derived(`radix-${contentUid}`);

  let wrapper = $state<HTMLSpanElement | null>(null);
  let trigger = $state<HTMLButtonElement | null>(null);
  let content = $state<HTMLDivElement | null>(null);
  let itemEls: (HTMLDivElement | null)[] = $state([]);
  let open = $state(false);
  let highlighted = $state(-1);
  let invalid = $state(false);
  let isFormControl = $state(false);
  let popper = $state<HTMLDivElement | null>(null);
  let viewport = $state<HTMLDivElement | null>(null);
  let popperStyle = $state(unplacedStyle);
  let placedSide = $state("bottom");
  let placedAlign = $state("start");
  let positioned = $state(false);
  let canScrollUp = $state(false);
  let canScrollDown = $state(false);

  const selected = $derived(options.find((option) => option.value === value));
  const showError = $derived(invalid && required && !value);
  const placeholder = $derived(value === "");
  const describedBy = $derived([aria["aria-describedby"], showError ? errorId : ""].filter(Boolean).join(" ") || undefined);
  const isCurrent = (option: SelectOption) => option.value === value && !option.disabled;

  function clearValidation() {
    const control = wrapper?.querySelector("select");
    if (control) {
      control.setCustomValidity("");
      delete control.dataset.localizedInvalid;
    }
  }

  $effect(() => {
    void value;
    clearValidation();
  });

  // Radix renders the hidden native <select> only when the trigger sits inside a form.
  $effect(() => {
    isFormControl = !!trigger?.closest("form");
  });

  // Floating UI keeps the popup placed while open (same middleware as Radix Popper).
  $effect(() => {
    if (!open || !trigger || !popper || !content) return;
    return placePopper(trigger, popper, content, (placed) => {
      popperStyle = placed.style;
      placedSide = placed.side;
      placedAlign = placed.align;
      positioned = true;
    });
  });

  // Page scroll is locked while open, as react-remove-scroll does for Radix.
  $effect(() => {
    if (!open) return;
    return lockScroll(() => content);
  });

  // Everything outside the popup is hidden from assistive tech while open (Radix hideOthers).
  $effect(() => {
    if (!open || !content) return;
    return hideOthers(content);
  });

  // Like Radix, a window blur or resize closes the popup.
  $effect(() => {
    if (!open) return;
    const onWindowChange = () => close();
    window.addEventListener("blur", onWindowChange);
    window.addEventListener("resize", onWindowChange);
    return () => {
      window.removeEventListener("blur", onWindowChange);
      window.removeEventListener("resize", onWindowChange);
    };
  });

  // Scroll buttons exist only while the viewport can scroll that way (Radix checks after positioning).
  $effect(() => {
    if (!open || !positioned || !viewport) return;
    const el = viewport;
    const update = () => {
      canScrollUp = el.scrollTop > 0;
      canScrollDown = Math.ceil(el.scrollTop) < el.scrollHeight - el.clientHeight;
    };
    update();
    el.addEventListener("scroll", update);
    return () => el.removeEventListener("scroll", update);
  });

  // Hovering or pressing a scroll button scrolls by one item every 50 ms until the pointer leaves.
  let autoScrollTimer: number | null = null;
  function stopAutoScroll() {
    if (autoScrollTimer !== null) window.clearInterval(autoScrollTimer);
    autoScrollTimer = null;
  }
  function startAutoScroll(direction: 1 | -1) {
    if (autoScrollTimer !== null) return;
    autoScrollTimer = window.setInterval(() => {
      const current = options.findIndex(isCurrent);
      const item = itemEls[current >= 0 ? current : (enabledIndexes()[0] ?? -1)];
      if (viewport && item) viewport.scrollTop += direction * item.offsetHeight;
    }, 50);
  }
  $effect(() => {
    if (!canScrollUp && !canScrollDown) stopAutoScroll();
    return stopAutoScroll;
  });

  function scrollButtonMove(direction: 1 | -1) {
    if (highlighted >= 0) void highlight(-1);
    startAutoScroll(direction);
  }

  $effect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (content?.contains(target) || trigger?.contains(target)) return;
      close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  });

  function enabledIndexes() {
    return options.flatMap((option, index) => (option.disabled ? [] : [index]));
  }

  async function highlight(index: number) {
    highlighted = index;
    await tick();
    const target = index >= 0 ? itemEls[index] : content;
    target?.focus({ preventScroll: true });
    if (index >= 0) target?.scrollIntoView?.({ block: "nearest" });
  }

  async function openMenu() {
    if (disabled || open) return;
    open = true;
    const current = options.findIndex(isCurrent);
    await tick();
    await highlight(current >= 0 ? current : (enabledIndexes()[0] ?? -1));
  }

  function close() {
    open = false;
    highlighted = -1;
    triggerPointerDownPos = null;
    positioned = false;
    popperStyle = unplacedStyle;
    canScrollUp = false;
    canScrollDown = false;
    trigger?.focus({ preventScroll: true });
  }

  function pick(option: SelectOption) {
    if (option.disabled) return;
    clearValidation();
    invalid = false;
    if (option.value !== value) onValueChange(option.value);
    close();
  }

  function move(step: 1 | -1 | "first" | "last") {
    const enabled = enabledIndexes();
    if (!enabled.length) return;
    const at = enabled.indexOf(highlighted);
    let next: number;
    if (step === "first") next = enabled[0];
    else if (step === "last") next = enabled[enabled.length - 1];
    else if (at < 0) next = enabled[0];
    else next = enabled[Math.max(0, Math.min(enabled.length - 1, at + step))];
    void highlight(next);
  }

  // Typeahead: a short burst of keys jumps to the first enabled item starting with it.
  let search = "";
  let searchTimer: number | undefined;
  function typeahead(key: string): number {
    window.clearTimeout(searchTimer);
    search += key.toLowerCase();
    searchTimer = window.setTimeout(() => { search = ""; }, 1000);
    const enabled = enabledIndexes();
    const start = Math.max(0, enabled.indexOf(highlighted));
    const ordered = [...enabled.slice(start + (search.length === 1 ? 1 : 0)), ...enabled.slice(0, start + (search.length === 1 ? 1 : 0))];
    return ordered.find((index) => options[index].label.toLowerCase().startsWith(search)) ?? -1;
  }

  function onTriggerKeydown(event: KeyboardEvent) {
    if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      void openMenu();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const index = typeahead(event.key);
      if (index >= 0 && options[index].value !== value) onValueChange(options[index].value);
    }
  }

  function onContentKeydown(event: KeyboardEvent) {
    const keys: Record<string, () => void> = {
      ArrowDown: () => move(1),
      ArrowUp: () => move(-1),
      Home: () => move("first"),
      End: () => move("last"),
      Enter: () => { if (options[highlighted]) pick(options[highlighted]); },
      " ": () => { if (search) typeahead(" "); else if (options[highlighted]) pick(options[highlighted]); },
      Escape: () => close(),
      Tab: () => {},
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      action();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const index = typeahead(event.key);
      if (index >= 0) void highlight(index);
    }
  }

  function onTriggerPointerdown(event: PointerEvent) {
    if (event.button !== 0 || event.ctrlKey || event.pointerType !== "mouse") return;
    event.preventDefault();
    trigger?.focus({ preventScroll: true });
    triggerPointerDownPos = { x: Math.round(event.pageX), y: Math.round(event.pageY) };
    void openMenu();
  }

  // Like Radix: after a mouse press opens the menu, releasing within 10px of that press does not
  // pick the item under the pointer; releasing farther away outside the popup closes it.
  let triggerPointerDownPos = $state<{ x: number; y: number } | null>(null);
  $effect(() => {
    if (!content || !triggerPointerDownPos) return;
    const start = triggerPointerDownPos;
    const popup = content;
    let delta = { x: 0, y: 0 };
    const onMove = (event: PointerEvent) => {
      delta = { x: Math.abs(Math.round(event.pageX) - start.x), y: Math.abs(Math.round(event.pageY) - start.y) };
    };
    const onUp = (event: PointerEvent) => {
      if (delta.x <= 10 && delta.y <= 10) event.preventDefault();
      else if (!event.composedPath().includes(popup)) close();
      document.removeEventListener("pointermove", onMove);
      triggerPointerDownPos = null;
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp, { capture: true, once: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp, { capture: true });
    };
  });

  // Mouse picks on pointerup (so press, drag and release works); touch and pen pick on click.
  let itemPointerType = "";
  function onItemPointerMove(event: PointerEvent, option: SelectOption, index: number) {
    itemPointerType = event.pointerType;
    if (option.disabled) { if (highlighted >= 0) void highlight(-1); }
    else if (event.pointerType === "mouse" && highlighted !== index) void highlight(index);
  }
  function onItemPointerUp(event: PointerEvent, option: SelectOption) {
    if (event.defaultPrevented || option.disabled) return;
    if (itemPointerType === "mouse") pick(option);
  }
  function onItemClick(option: SelectOption) {
    if (!option.disabled && itemPointerType !== "mouse") pick(option);
  }

  function onTriggerClick(event: MouseEvent) {
    // Mouse opens on pointerdown; touch, pen and synthetic clicks open here.
    if ((event as PointerEvent).pointerType === "mouse") return;
    void openMenu();
  }

  function onInvalid(event: Event) {
    if (!(event.target instanceof HTMLSelectElement)) return;
    event.preventDefault();
    event.target.setCustomValidity(locale.ui("Required field."));
    invalid = true;
    const firstInvalid = event.target.form?.querySelector(":invalid");
    if (!firstInvalid || firstInvalid === event.target) trigger?.focus({ preventScroll: true });
  }

  function portal(node: HTMLElement) {
    (getContainer() ?? document.body).appendChild(node);
    return { destroy: () => node.remove() };
  }
</script>

<IdSource bind:id={contentUid} />

{#snippet control()}
  <span class="modexa-select" bind:this={wrapper} oninvalidcapture={onInvalid}>
    <button
      bind:this={trigger}
      type="button"
      role="combobox"
      aria-controls={open ? contentId : undefined}
      aria-expanded={open}
      aria-required={required || undefined}
      aria-autocomplete="none"
      dir="ltr"
      data-state={open ? "open" : "closed"}
      disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-placeholder={placeholder ? "" : undefined}
      {...aria}
      id={triggerId}
      class="modexa-select-trigger"
      aria-labelledby={label != null ? `${triggerId}-label` : aria["aria-labelledby"]}
      aria-invalid={showError || aria["aria-invalid"] || undefined}
      aria-describedby={describedBy}
      data-radix-popper-side={open ? placedSide : undefined}
      data-radix-popper-align={open ? placedAlign : undefined}
      onkeydown={onTriggerKeydown}
      onpointerdown={onTriggerPointerdown}
      onclick={onTriggerClick}
    >
      <span class="modexa-select-value"><span style="pointer-events: none;">{selected?.label ?? ""}</span></span><span aria-hidden="true" class="modexa-select-chevron"><Icon name="chevron" size={16} /></span>
    </button>{#if isFormControl}
      <select
        aria-hidden="true"
        {required}
        tabindex="-1"
        {name}
        {disabled}
        value={value}
        style="position: absolute; border: 0px; width: 1px; height: 1px; padding: 0px; margin: -1px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); white-space: nowrap; overflow-wrap: normal;"
      >
        {#if value === ""}<option value=""></option>{/if}
        {#each options as option (option.value)}
          <option value={option.value || emptyOption} disabled={option.disabled}>{option.label}</option>
        {/each}
      </select>
    {/if}{#if showError}<span id={errorId} class="modexa-select-error" role="alert">{locale.ui("Required field.")}</span>{/if}
  </span>
{/snippet}

{#if label == null}
  {@render control()}
{:else}
  <div class="admin-field">
    <label id={`${triggerId}-label`} for={triggerId}>{label}</label>{@render control()}
  </div>
{/if}

{#if open}
  <div use:portal bind:this={popper} data-radix-popper-content-wrapper="" dir="ltr" style={popperStyle}>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      bind:this={content}
      data-side={placedSide}
      data-align={placedAlign}
      role="listbox"
      id={contentId}
      data-state="open"
      dir="ltr"
      class="modexa-select-content"
      tabindex="-1"
      style="box-sizing: border-box; display: flex; flex-direction: column; outline: none; --radix-select-content-transform-origin: var(--radix-popper-transform-origin); --radix-select-content-available-width: var(--radix-popper-available-width); --radix-select-content-available-height: var(--radix-popper-available-height); --radix-select-trigger-width: var(--radix-popper-anchor-width); --radix-select-trigger-height: var(--radix-popper-anchor-height); pointer-events: auto;"
      onkeydown={onContentKeydown}
    >
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- static style Radix injects to hide the viewport scrollbar -->
      {@html "<style>[data-radix-select-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}[data-radix-select-viewport]::-webkit-scrollbar{display:none}</style>"}{#if canScrollUp}<div aria-hidden="true" class="modexa-select-scroll modexa-select-scroll-up" style="flex-shrink: 0;" onpointerdown={() => startAutoScroll(-1)} onpointermove={() => scrollButtonMove(-1)} onpointerleave={stopAutoScroll}><Icon name="chevron" size={16} /></div>{/if}<div bind:this={viewport} data-radix-select-viewport="" role="presentation" class="modexa-select-viewport" style="position: relative; flex: 1 1 0%; overflow: hidden auto;">
        {#each options as option, index (option.value)}
          {@const textId = `radix-${uid}-item-${index}`}
          {@const checked = (option.value || emptyOption) === value}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <div
            bind:this={itemEls[index]}
            role="option"
            aria-labelledby={textId}
            aria-selected={isCurrent(option)}
            data-state={checked ? "checked" : "unchecked"}
            tabindex={option.disabled ? undefined : -1}
            aria-disabled={option.disabled || undefined}
            data-disabled={option.disabled ? "" : undefined}
            class="modexa-select-item"
            data-current={isCurrent(option) ? "" : undefined}
            data-radix-collection-item=""
            data-highlighted={highlighted === index ? "" : undefined}
            onpointerdown={(event) => { itemPointerType = event.pointerType; }}
            onpointermove={(event) => onItemPointerMove(event, option, index)}
            onpointerleave={() => { if (highlighted === index) void highlight(-1); }}
            onpointerup={(event) => onItemPointerUp(event, option)}
            onclick={() => onItemClick(option)}
          >
            <span id={textId}>{option.label}</span><span class="modexa-select-indicator">{#if option.value === "" && value === "" && !option.disabled}<Icon name="check" size={16} />{:else if checked}<span aria-hidden="true"><Icon name="check" size={16} /></span>{/if}</span>
          </div>
        {/each}
      </div>{#if canScrollDown}<div aria-hidden="true" class="modexa-select-scroll" style="flex-shrink: 0;" onpointerdown={() => startAutoScroll(1)} onpointermove={() => scrollButtonMove(1)} onpointerleave={stopAutoScroll}><Icon name="chevron" size={16} /></div>{/if}
    </div>
  </div>
{/if}
