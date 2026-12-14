import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { locale } from "../i18n/locale.svelte";
import Pagination from "./Pagination.svelte";

afterEach(() => cleanup());

describe("Pagination", () => {
  it("pages and changes page size", async () => {
    const onPage = vi.fn();
    const onPageSize = vi.fn();
    const { container } = render(Pagination, { page: 1, pageSize: 20, pageCount: 3, total: 45, onPage, onPageSize });
    await fireEvent.click(screen.getByLabelText(locale.ui("Next page")));
    expect(onPage).toHaveBeenCalledWith(2);
    const select = container.querySelector("select")!;
    select.value = "50";
    await fireEvent.change(select);
    expect(onPageSize).toHaveBeenCalledWith(50);
  });

  it("hides when everything fits on the smallest page", () => {
    const { container } = render(Pagination, { page: 1, pageSize: 20, pageCount: 1, total: 10, onPage: () => {}, onPageSize: () => {} });
    expect(container.querySelector("nav")).toBeNull();
  });
});
