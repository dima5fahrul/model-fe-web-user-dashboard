import { expect, test } from "vitest";
import { logsPath, logsSignature, msFmt, pageFor } from "./logs";

const none = { model: "", tier: "", status: "", key: "", q: "" };

test("logsPath waits for a range", () => {
  expect(logsPath(null, none, 1, 20)).toBeNull();
});

test("logsPath adds only the filters that are set", () => {
  expect(logsPath({ from: "2026-12-01", to: "2026-12-10" }, { model: "m1", tier: "", status: "error", key: "", q: "halo" }, 2, 20))
    .toBe("/api/v1/me/logs?from=2026-12-01&to=2026-12-10&page=2&page_size=20&model_id=m1&status=error&q=halo");
});

test("a changed filter or range sends the page back to 1", () => {
  const range = { from: "2026-12-01", to: "2026-12-10" };
  const picked = { sig: logsSignature(range, none), page: 3 };
  expect(pageFor(picked, logsSignature(range, none))).toBe(3);
  expect(pageFor(picked, logsSignature(range, { ...none, tier: "simple" }))).toBe(1);
  expect(pageFor(picked, logsSignature({ ...range, to: "2026-12-09" }, none))).toBe(1);
});

test("msFmt", () => {
  const dec = (n: number) => n.toFixed(1);
  expect(msFmt(null, dec)).toBe("-");
  expect(msFmt(412.6, dec)).toBe("413 ms");
  expect(msFmt(1500, dec)).toBe("1.5 s");
});
