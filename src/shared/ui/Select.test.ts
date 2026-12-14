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
