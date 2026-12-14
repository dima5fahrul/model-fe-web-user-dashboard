// What Radix Select gets from the aria-hidden package while open: every element outside the popup
// (walking down from <body>, live regions and scripts kept) gets aria-hidden="true" and
// data-aria-hidden="true"; undo restores what was there before. Calls nest by counting.

const counts = new WeakMap<Element, number>();
const preHidden = new WeakSet<Element>();
const MARKER = "data-aria-hidden";

export function hideOthers(target: Element): () => void {
  const body = target.ownerDocument.body;
  const keep = [target, ...body.querySelectorAll("[aria-live], script")];
  const path = new Set<Element>();
  for (const el of keep) for (let n: Element | null = el; n && n !== body; n = n.parentElement) path.add(n);
  const stop = new Set(keep);
  const hidden: Element[] = [];
  const deep = (parent: Element) => {
    if (stop.has(parent)) return;
    for (const node of parent.children) {
      if (path.has(node)) { deep(node); continue; }
      const count = (counts.get(node) ?? 0) + 1;
      counts.set(node, count);
      hidden.push(node);
      if (count === 1) {
        const attr = node.getAttribute("aria-hidden");
        if (attr !== null && attr !== "false") preHidden.add(node);
        else node.setAttribute("aria-hidden", "true");
        node.setAttribute(MARKER, "true");
      }
    }
  };
  deep(body);
  return () => {
    for (const node of hidden) {
      const count = (counts.get(node) ?? 1) - 1;
      counts.set(node, count);
      if (count > 0) continue;
      if (!preHidden.has(node)) node.removeAttribute("aria-hidden");
      preHidden.delete(node);
      node.removeAttribute(MARKER);
    }
  };
}
