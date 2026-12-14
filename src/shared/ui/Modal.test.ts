import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ModalProbe from "./test/ModalProbe.svelte";

let showModal: ReturnType<typeof vi.fn>;
let close: ReturnType<typeof vi.fn>;

beforeEach(() => {
  showModal = vi.fn(function (this: HTMLDialogElement) { this.setAttribute("open", ""); });
  close = vi.fn(function (this: HTMLDialogElement) { this.removeAttribute("open"); });
  HTMLDialogElement.prototype.showModal = showModal as unknown as () => void;
  HTMLDialogElement.prototype.close = close as unknown as () => void;
});
afterEach(() => cleanup());

describe("Modal", () => {
  it("opens with showModal and renders the body", () => {
    render(ModalProbe, { open: true, onClose: () => {} });
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Edit" })).toBeTruthy();
    expect(screen.getByText("Body")).toBeTruthy();
  });

  it("Escape calls onClose without closing itself", async () => {
    const onClose = vi.fn();
    const { container } = render(ModalProbe, { open: true, onClose });
    const dialog = container.querySelector("dialog")!;
    const cancel = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
  });

  it("backdrop click calls onClose, inner click does not", async () => {
    const onClose = vi.fn();
    const { container } = render(ModalProbe, { open: true, onClose });
    await fireEvent.click(screen.getByText("Body"));
    expect(onClose).not.toHaveBeenCalled();
    await fireEvent.click(container.querySelector("dialog")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
