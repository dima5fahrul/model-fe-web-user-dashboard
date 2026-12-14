// Full page navigations, kept behind one module so callers can be tested without a real browser.
export function reloadPage(): void {
  window.location.reload();
}

export function goTo(url: string): void {
  window.location.href = url;
}
