// Counterpart of the prototype's useWidth(): reports the element's width (at least 240) now and on resize.
// Usage: <div use:elementWidth={(w) => (width = w)}>, with `width` starting at 600 like the prototype.
export function elementWidth(el: HTMLElement, onWidth: (w: number) => void) {
  let cb = onWidth;
  const ro = new ResizeObserver(() => cb(Math.max(240, el.clientWidth)));
  ro.observe(el);
  cb(Math.max(240, el.clientWidth));
  return {
    update(next: (w: number) => void) { cb = next; },
    destroy() { ro.disconnect(); },
  };
}
