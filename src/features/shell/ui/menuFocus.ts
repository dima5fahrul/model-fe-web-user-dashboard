// While the mobile menu is open: Escape closes it, Tab cycles inside the sidebar, the close button
// gets focus. The returned cleanup gives focus back to the menu button (P:layout/AppLayout.tsx).
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function trapMenuFocus(sidebar: HTMLElement, close: () => void, restoreFocus: () => void): () => void {
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const visible = Array.from(sidebar.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
    const first = visible[0];
    const last = visible[visible.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  const focusFrame = window.requestAnimationFrame(() => sidebar.querySelector<HTMLElement>(".app-sidebar-close")?.focus());
  window.addEventListener("keydown", onKeyDown);
  return () => {
    window.cancelAnimationFrame(focusFrame);
    window.removeEventListener("keydown", onKeyDown);
    restoreFocus();
  };
}
