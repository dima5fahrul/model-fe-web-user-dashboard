import { cleanup, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { apiPost } from "../data/apiClient";
import { locale } from "../i18n/locale.svelte";
import { installMutationInvalidation, queryClient } from "./queryClient";
import ResourceProbe from "./test/ResourceProbe.svelte";
import type { ApiResource } from "./resource.svelte";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

let fetchMock: ReturnType<typeof vi.fn>;

async function flush(ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
  await tick();
}

const text = (id: string) => screen.getAllByTestId(id).map((e) => e.textContent);

beforeAll(() => { installMutationInvalidation(); });

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock = vi.fn(async (path: string) => jsonResponse({ data: { path }, error: null }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("createApiResource", () => {
  it("dedupes identical concurrent GETs", async () => {
    render(ResourceProbe, { path: "/api/v1/me/keys" });
    render(ResourceProbe, { path: "/api/v1/me/keys" });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(text("loading")).toEqual(["false", "false"]);
  });

  it("reuses a shared path across mounts within 15 s", async () => {
    const first = render(ResourceProbe, { path: "/api/v1/me/profile" });
    await flush();
    first.unmount();
    await flush(5_000);
    render(ResourceProbe, { path: "/api/v1/me/profile" });
    expect(text("loading")).toEqual(["false"]);
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refetches a non-shared path on every mount, with a skeleton", async () => {
    const first = render(ResourceProbe, { path: "/api/v1/me/keys" });
    await flush();
    first.unmount();
    await flush(10);
    render(ResourceProbe, { path: "/api/v1/me/keys" });
    expect(text("loading")).toEqual(["true"]);
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["success", 200],
    ["failure", 500],
  ])("marks the cache stale after a mutation (%s) without refetching what is on screen", async (_l, status) => {
    const shown = render(ResourceProbe, { path: "/api/v1/me/profile" });
    await flush();
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse(status === 200 ? { data: {}, error: null } : { data: null, error: { code: "X", message: "x" } }, status));
    await apiPost("/api/v1/me/profile", {}).catch(() => undefined);
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2); // the GET and the POST only
    shown.unmount();
    render(ResourceProbe, { path: "/api/v1/me/profile" });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("refetches on remount when a GET resolved after a mutation", async () => {
    let release!: () => void;
    fetchMock.mockImplementationOnce((path: string) => new Promise<Response>((resolve) => {
      release = () => resolve(jsonResponse({ data: { path }, error: null }));
    }));
    const shown = render(ResourceProbe, { path: "/api/v1/me/profile" });
    await flush();
    await apiPost("/api/v1/me/profile", {});
    release();
    await flush();
    expect(text("data")).toEqual([JSON.stringify({ path: "/api/v1/me/profile" })]);
    shown.unmount();
    render(ResourceProbe, { path: "/api/v1/me/profile" });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("keeps caching a shared GET when unmounted mid-fetch", async () => {
    fetchMock.mockImplementationOnce((path: string) => new Promise<Response>((resolve) => {
      setTimeout(() => resolve(jsonResponse({ data: { path }, error: null })), 100);
    }));
    const first = render(ResourceProbe, { path: "/api/v1/me/profile" });
    await flush();
    first.unmount();
    await flush(200);
    render(ResourceProbe, { path: "/api/v1/me/profile" });
    expect(text("loading")).toEqual(["false"]);
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("translates an ApiError and does not navigate", async () => {
    const before = window.location.href;
    fetchMock.mockImplementation(async () =>
      jsonResponse({ data: null, error: { code: "INVALID_TOKEN", message: "bad" } }, 401));
    render(ResourceProbe, { path: "/api/v1/me/keys" });
    await flush();
    expect(text("error")).toEqual([locale.feedback("INVALID_TOKEN")]);
    expect(text("data")).toEqual(["null"]);
    expect(text("loading")).toEqual(["false"]);
    expect(window.location.href).toBe(before);
  });

  it("shows the generic error for a non-JSON response", async () => {
    fetchMock.mockImplementation(async () => new Response("<html></html>", { status: 502 }));
    render(ResourceProbe, { path: "/api/v1/me/keys" });
    await flush();
    expect(text("error")).toEqual([locale.t("common.error.generic")]);
  });

  it("keeps the data of the latest path when an earlier response arrives late", async () => {
    fetchMock.mockImplementation((path: string) => new Promise<Response>((resolve) => {
      setTimeout(() => resolve(jsonResponse({ data: { path }, error: null })), path.endsWith("/a") ? 200 : 10);
    }));
    const probe = render(ResourceProbe, { path: "/api/v1/me/a" });
    await flush();
    await probe.rerender({ path: "/api/v1/me/b" });
    await flush(300);
    expect(text("data")).toEqual([JSON.stringify({ path: "/api/v1/me/b" })]);
  });

  it("waits without fetching while the path is null", async () => {
    render(ResourceProbe, { path: null });
    await flush();
    expect(text("loading")).toEqual(["true"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reloads quietly and applies mutate()", async () => {
    let resource!: ApiResource<unknown>;
    render(ResourceProbe, { path: "/api/v1/me/keys", onResource: (r: ApiResource<unknown>) => { resource = r; } });
    await flush();
    const pending = resource.reload();
    await tick();
    expect(text("loading")).toEqual(["false"]);
    await flush();
    await pending;
    expect(fetchMock).toHaveBeenCalledTimes(2);
    resource.mutate({ local: true });
    await tick();
    expect(text("data")).toEqual([JSON.stringify({ local: true })]);
  });
});
