import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiBlob, apiGet, apiPost, isAbortError, onMutationSettled } from "./apiClient";
import { clearToken, setToken } from "./token";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  fetchMock.mockReset();
  clearToken();
});

function lastHeaders(): Record<string, string> {
  return (fetchMock.mock.calls.at(-1)?.[1]?.headers ?? {}) as Record<string, string>;
}

describe("apiClient", () => {
  it("unwraps the data envelope", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: { x: 1 }, error: null }));
    await expect(apiGet("/api/v1/me/x")).resolves.toEqual({ x: 1 });
    expect(lastHeaders()["Content-Type"]).toBe("application/json");
  });

  it("throws ApiError from the error envelope", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: null, error: { code: "INVALID_TOKEN", message: "m" } }, 401));
    const err = await apiGet("/x").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe("INVALID_TOKEN");
    expect((err as ApiError).status).toBe(401);
    expect((err as ApiError).message).toBe("m");
  });

  it("rejects with a non-ApiError on an HTML response", async () => {
    fetchMock.mockResolvedValue(new Response("<html></html>", { status: 502 }));
    const err = await apiGet("/x").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SyntaxError);
    expect(err).not.toBeInstanceOf(ApiError);
  });

  it("uses UNKNOWN_ERROR when a failed response has no error body", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: null, error: null }, 500));
    const err = await apiGet("/x").catch((e: unknown) => e);
    expect((err as ApiError).code).toBe("UNKNOWN_ERROR");
    expect((err as ApiError).status).toBe(500);
  });

  it("sends Authorization only when a token exists", async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ data: 1, error: null }));
    await apiGet("/x");
    expect(lastHeaders().Authorization).toBeUndefined();
    setToken("tok");
    await apiGet("/x");
    expect(lastHeaders().Authorization).toBe("Bearer tok");
  });

  it("notifies mutation listeners even when the mutation fails", async () => {
    const listener = vi.fn();
    const off = onMutationSettled(listener);
    fetchMock.mockResolvedValue(jsonResponse({ data: null, error: { code: "BAD", message: "m" } }, 400));
    await expect(apiPost("/x", { a: 1 })).rejects.toBeInstanceOf(ApiError);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", body: '{"a":1}' });
    off();
  });

  it("reads the filename from Content-Disposition, defaulting to invoice.pdf", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("pdf", { headers: { "Content-Disposition": 'attachment; filename="INV-1.pdf"' } }),
    );
    expect((await apiBlob("/inv")).filename).toBe("INV-1.pdf");
    fetchMock.mockResolvedValueOnce(new Response("pdf"));
    const res = await apiBlob("/inv");
    expect(res.filename).toBe("invoice.pdf");
    expect(await res.blob.text()).toBe("pdf");
  });

  it("rejects with an abort error when the signal is aborted", async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}));
    const ctrl = new AbortController();
    const p = apiGet("/x", { signal: ctrl.signal });
    ctrl.abort();
    const err = await p.catch((e: unknown) => e);
    expect(isAbortError(err)).toBe(true);
  });
});
