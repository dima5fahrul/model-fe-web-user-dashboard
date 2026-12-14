import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { locale } from "../i18n/locale.svelte";
import AsyncProbe from "./test/AsyncProbe.svelte";

afterEach(() => cleanup());

describe("Async", () => {
  it("renders the skeleton while loading", () => {
    const { container } = render(AsyncProbe, { loading: true, error: null });
    expect(container.querySelector('[role="status"][aria-busy="true"]')).toBeTruthy();
    expect(container.querySelector(".skel")).toBeTruthy();
    expect(screen.queryByText("Content")).toBeNull();
  });

  it("shows the error with a translated retry button", async () => {
    const onRetry = vi.fn();
    render(AsyncProbe, { loading: false, error: "Boom", onRetry });
    expect(screen.getByRole("alert").textContent).toContain("Boom");
    await fireEvent.click(screen.getByRole("button", { name: locale.ui("Try again") }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("renders children when loaded", () => {
    render(AsyncProbe, { loading: false, error: null });
    expect(screen.getByText("Content")).toBeTruthy();
  });
});
