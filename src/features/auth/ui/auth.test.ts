import { afterEach, beforeEach, expect, test, vi } from "vitest";

const fetchMock = vi.fn();

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

async function start(url: string) {
  history.replaceState(null, "", url);
  const { bootstrap } = await import("../../../app/bootstrap");
  const { unmount } = await import("svelte");
  const app = bootstrap(document.getElementById("root")!);
  await vi.waitFor(() => expect(document.querySelector("form.login-form")).not.toBeNull());
  return () => unmount(app);
}

function type(selector: string, value: string): void {
  const input = document.querySelector<HTMLInputElement>(selector)!;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function submit(): void {
  document.querySelector<HTMLFormElement>("form.login-form")!.requestSubmit();
}

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  sessionStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  document.body.innerHTML = '<div id="root"></div>';
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

test("login without 'remember me' keeps the token in sessionStorage and opens /me", async () => {
  fetchMock.mockResolvedValue(reply(200, { data: { access_token: "tok", token_type: "bearer", expires_in: 1 }, error: null }));
  const stop = await start("/login");
  type('input[name="email"]', "a@b.test");
  type('input[name="password"]', "secret");
  const remember = document.querySelector<HTMLInputElement>(".login-remember input")!;
  remember.click();
  submit();
  await vi.waitFor(() => expect(location.pathname).toBe("/me"));
  expect(sessionStorage.getItem("ai_gateway_token")).toBe("tok");
  expect(localStorage.getItem("ai_gateway_token")).toBeNull();
  const [path, init] = fetchMock.mock.calls[0];
  expect(path).toBe("/api/v1/auth/login");
  expect(JSON.parse(init.body)).toEqual({ email: "a@b.test", password: "secret", remember: false });
  stop();
});

test("AUTH_INVALID_CREDENTIALS shows the translated feedback in the form", async () => {
  fetchMock.mockResolvedValue(reply(401, { data: null, error: { code: "AUTH_INVALID_CREDENTIALS", message: "x" } }));
  const stop = await start("/login");
  const { locale } = await import("../../../shared/i18n/locale.svelte");
  type('input[name="email"]', "a@b.test");
  type('input[name="password"]', "wrong");
  submit();
  await vi.waitFor(() => expect(document.querySelector('[role="alert"]')?.textContent).toBe(locale.feedback("AUTH_INVALID_CREDENTIALS")));
  expect(location.pathname).toBe("/login");
  stop();
});

test("?token= fills the invitation token field", async () => {
  const stop = await start("/register?token=123456");
  expect(document.querySelector<HTMLInputElement>('input[autocomplete="one-time-code"]')!.value).toBe("123456");
  expect(document.querySelector(".auth-invite-note")).toBeNull();
  stop();
});

test("#verify=abc activates the company with that token", async () => {
  fetchMock.mockResolvedValue(reply(200, { data: { email: "pic@acme.test" }, error: null }));
  const stop = await start("/register#verify=abc");
  const [pw, confirm] = document.querySelectorAll<HTMLInputElement>('input[type="password"]');
  type('input[type="password"]', "password1");
  confirm.value = "password1";
  confirm.dispatchEvent(new Event("input", { bubbles: true }));
  expect(pw.value).toBe("password1");
  submit();
  await vi.waitFor(() => expect(document.querySelector(".auth-success")).not.toBeNull());
  const [path, init] = fetchMock.mock.calls[0];
  expect(path).toBe("/api/v1/auth/company/verify");
  expect(JSON.parse(init.body)).toEqual({ token: "abc", password: "password1" });
  stop();
});
