import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SelectProbe from "./test/SelectProbe.svelte";
import SelectInModalProbe from "./test/SelectInModalProbe.svelte";

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.removeAttribute("open"); };
});
afterEach(() => cleanup());

const highlighted = () => document.querySelector(".modexa-select-item[data-highlighted]")?.textContent;

describe("Select", () => {
  it("renders the Radix trigger with data-placeholder for an empty value", () => {
    render(SelectProbe);
    const trigger = screen.getByRole("combobox");
    expect(trigger.getAttribute("data-state")).toBe("closed");
    expect(trigger.hasAttribute("data-placeholder")).toBe(true);
    expect(trigger.getAttribute("aria-labelledby")).toBe(`${trigger.id}-label`);
    expect(trigger.querySelector(".modexa-select-value > span")!.textContent).toBe("Pick one");
  });

  it("opens with Enter and Space, highlights with ArrowDown, picks with Enter", async () => {
    const onValueChange = vi.fn();
    render(SelectProbe, { onValueChange });
    const trigger = screen.getByRole("combobox");
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    const listbox = screen.getByRole("listbox");
    expect(trigger.getAttribute("data-state")).toBe("open");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(listbox.id);
    expect(listbox.getAttribute("data-state")).toBe("open");
    expect(highlighted()).toBe("Pick one");
    expect(document.querySelector(".modexa-select-item[data-current]")!.textContent).toBe("Pick one");
    expect(document.querySelector('[role="option"][data-disabled]')!.getAttribute("aria-disabled")).toBe("true");

    await fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(highlighted()).toBe("Alpha");
    await fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(highlighted()).toBe("Gamma"); // skips the disabled item
    await fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    await tick();
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger.hasAttribute("data-placeholder")).toBe(false);
    expect(trigger.textContent).toContain("Gamma");
    expect(document.activeElement).toBe(trigger);

    await fireEvent.keyDown(trigger, { key: " " });
    await tick();
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(highlighted()).toBe("Gamma");
    expect(document.querySelector('[role="option"][data-state="checked"] .modexa-select-indicator > span[aria-hidden="true"]')).toBeTruthy();
  });

  it("Escape closes and returns focus to the trigger", async () => {
    render(SelectProbe, { initial: "a" });
    const trigger = screen.getByRole("combobox");
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    expect(document.activeElement?.textContent).toBe("Alpha");
    await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await tick();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger.getAttribute("data-state")).toBe("closed");
    expect(document.activeElement).toBe(trigger);
  });

  it("portals the popup into the modal dialog", async () => {
    render(SelectInModalProbe);
    const trigger = screen.getByRole("combobox");
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    const listbox = screen.getByRole("listbox");
    expect(listbox.closest("dialog")).toBe(document.querySelector("dialog"));
    expect(listbox.parentElement!.hasAttribute("data-radix-popper-content-wrapper")).toBe(true);
  });
});

describe("Select popup extras", () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("locks body scroll while open and restores it on close", async () => {
    render(SelectProbe, { initial: "a" });
    const trigger = screen.getByRole("combobox");
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(false);
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    expect(document.body.getAttribute("data-scroll-locked")).toBe("1");
    expect([...document.head.querySelectorAll("style")].some((s) => s.textContent?.includes("body[data-scroll-locked]"))).toBe(true);
    const outside = new WheelEvent("wheel", { bubbles: true, cancelable: true });
    document.body.dispatchEvent(outside);
    expect(outside.defaultPrevented).toBe(true);
    const inside = new WheelEvent("wheel", { bubbles: true, cancelable: true });
    document.querySelector('[role="option"]')!.dispatchEvent(inside);
    expect(inside.defaultPrevented).toBe(false);
    await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await tick();
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(false);
    expect([...document.head.querySelectorAll("style")].some((s) => s.textContent?.includes("body[data-scroll-locked]"))).toBe(false);
  });

  it("places the popup and shows scroll buttons only in a scrollable direction", async () => {
    const proto = HTMLElement.prototype;
    const isViewport = (el: HTMLElement) => el.hasAttribute("data-radix-select-viewport");
    const scrollHeight = vi.spyOn(proto, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) { return isViewport(this) ? 300 : 0; });
    const clientHeight = vi.spyOn(proto, "clientHeight", "get").mockImplementation(function (this: HTMLElement) { return isViewport(this) ? 100 : 0; });
    try {
      render(SelectProbe, { initial: "a" });
      await fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
      await tick();
      await flush();
      await tick();
      const wrapper = document.querySelector<HTMLElement>("[data-radix-popper-content-wrapper]")!;
      expect(wrapper.getAttribute("style")).toContain("transform: translate(12px, 6px)");
      expect(wrapper.getAttribute("style")).toContain("--radix-popper-available-height:");
      expect(screen.getByRole("listbox").getAttribute("data-side")).toBe("bottom");
      expect(document.querySelector(".modexa-select-scroll-up")).toBeNull();
      const down = document.querySelector(".modexa-select-scroll:not(.modexa-select-scroll-up)")!;
      expect(down.getAttribute("aria-hidden")).toBe("true");
      expect(down.getAttribute("style")).toBe("flex-shrink: 0;");

      const viewport = document.querySelector<HTMLElement>("[data-radix-select-viewport]")!;
      viewport.scrollTop = 200;
      await fireEvent.scroll(viewport);
      expect(document.querySelector(".modexa-select-scroll-up")).toBeTruthy();
      expect(document.querySelector(".modexa-select-scroll:not(.modexa-select-scroll-up)")).toBeNull();
    } finally {
      scrollHeight.mockRestore();
      clientHeight.mockRestore();
    }
  });
});

describe("Select pointer selection", () => {
  const option = (name: string) => screen.getByRole("option", { name });
  const mouse = (x: number, y: number) => ({ pointerType: "mouse", button: 0, clientX: x, clientY: y });
  // jsdom leaves pageX/pageY at 0, so give the events real page coordinates.
  const page = (event: Event) => {
    const init = event as PointerEvent;
    Object.defineProperty(event, "pageX", { value: init.clientX });
    Object.defineProperty(event, "pageY", { value: init.clientY });
    return event;
  };
  const pointer = async (type: string, el: Element, init: PointerEventInit) => {
    el.dispatchEvent(page(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, ...init })));
    await tick();
  };

  it("press on trigger, drag and release on an item selects it", async () => {
    const onValueChange = vi.fn();
    render(SelectProbe, { onValueChange });
    await pointer("pointerdown", screen.getByRole("combobox"), mouse(10, 10));
    await tick();
    await pointer("pointermove", option("Gamma"), mouse(10, 80));
    await pointer("pointerup", option("Gamma"), mouse(10, 80));
    await tick();
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("a release within 10px of the opening press does not select", async () => {
    const onValueChange = vi.fn();
    render(SelectProbe, { onValueChange });
    await pointer("pointerdown", screen.getByRole("combobox"), mouse(10, 10));
    await tick();
    await pointer("pointermove", option("Alpha"), mouse(15, 18));
    await pointer("pointerup", option("Alpha"), mouse(15, 18));
    await tick();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox")).toBeTruthy();
    // A later, separate mouse click on an item picks it.
    await pointer("pointerdown", option("Alpha"), mouse(15, 40));
    await pointer("pointerup", option("Alpha"), mouse(15, 40));
    await tick();
    expect(onValueChange).toHaveBeenCalledWith("a");
  });

  it("touch and pen pick on click, not on pointerup", async () => {
    const onValueChange = vi.fn();
    render(SelectProbe, { onValueChange });
    await fireEvent.click(screen.getByRole("combobox"));
    await tick();
    await fireEvent.pointerDown(option("Alpha"), { pointerType: "touch" });
    await fireEvent.pointerUp(option("Alpha"), { pointerType: "touch" });
    expect(onValueChange).not.toHaveBeenCalled();
    await fireEvent.click(option("Alpha"));
    await tick();
    expect(onValueChange).toHaveBeenCalledWith("a");
  });

  it("hovering a disabled item clears the highlight", async () => {
    render(SelectProbe, { initial: "a" });
    await fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    await tick();
    expect(highlighted()).toBe("Alpha");
    await fireEvent.pointerMove(option("Beta"), { pointerType: "mouse" });
    await tick();
    expect(highlighted()).toBeUndefined();
  });

  it("hides the rest of the page while open and closes on a window resize, like Radix", async () => {
    const { container } = render(SelectProbe);
    const trigger = screen.getByRole("combobox");
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    expect(screen.getByRole("listbox").id).toMatch(/^radix-/);
    expect(container.getAttribute("aria-hidden")).toBe("true");
    expect(container.getAttribute("data-aria-hidden")).toBe("true");
    window.dispatchEvent(new Event("resize"));
    await tick();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(container.hasAttribute("aria-hidden")).toBe(false);
    expect(container.hasAttribute("data-aria-hidden")).toBe(false);
  });

  it("restores aria-hidden on the page when unmounted while open", async () => {
    const outside = document.createElement("div");
    outside.setAttribute("aria-hidden", "false");
    document.body.appendChild(outside);
    const { container, unmount } = render(SelectProbe);
    await fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    await tick();
    expect(outside.getAttribute("aria-hidden")).toBe("true");
    unmount();
    await tick();
    expect(outside.hasAttribute("aria-hidden")).toBe(false);
    expect(outside.hasAttribute("data-aria-hidden")).toBe(false);
    expect(container.hasAttribute("aria-hidden")).toBe(false);
    outside.remove();
  });
});
