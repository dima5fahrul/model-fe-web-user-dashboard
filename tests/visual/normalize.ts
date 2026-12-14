// Serializes a DOM subtree so React (prototype) and Svelte (portal) output compare equal when
// they render the same thing. Self-contained on purpose: page.evaluate ships it by source text,
// so it must not reference anything outside its own body.
//
// - comments dropped (Svelte anchors), whitespace-only text between elements dropped,
//   other text trimmed and whitespace runs collapsed (except inside pre/code/textarea);
// - live form state attributes (value, checked, selected) dropped;
// - attributes sorted by name (frameworks emit them in different orders);
// - generated ids (React useId «r0» / :r0: / _r_0_, Svelte $props.id c1) renamed gid-N by first
//   appearance, in id and id-referencing attributes. Fixed ids stay literal;
// - one tag or text per line, indented by depth, so a line diff shows real hunks.
export function normalizeRoot(root: Element): string {
  const GENERATED = /«r[0-9a-z]+»|:r[0-9a-z]+:|_r_[0-9a-z]+_|(?<![A-Za-z0-9_])c\d+(?![A-Za-z0-9_])/g
  const ID_ATTRS = new Set(['id', 'for', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-activedescendant', 'aria-owns', 'aria-errormessage', 'list', 'headers', 'form'])
  const DROP_ATTRS = new Set(['value', 'checked', 'selected'])
  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
  const RAW = new Set(['pre', 'code', 'textarea'])
  const ids = new Map<string, string>()
  const lines: string[] = []

  const renameIds = (value: string) =>
    value.replace(GENERATED, (token) => {
      if (!ids.has(token)) ids.set(token, `gid-${ids.size}`)
      return ids.get(token) as string
    })
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

  const walk = (node: Node, depth: number, raw: boolean) => {
    const pad = '  '.repeat(depth)
    if (node.nodeType === 3) {
      const text = node.textContent ?? ''
      if (raw) { if (text) lines.push(pad + escape(text)); return }
      const collapsed = text.replace(/\s+/g, ' ').trim()
      if (collapsed) lines.push(pad + escape(collapsed))
      return
    }
    if (node.nodeType !== 1) return
    const el = node as Element
    const tag = el.tagName.toLowerCase()
    const attrs = [...el.attributes]
      .filter((a) => !DROP_ATTRS.has(a.name))
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      .map((a) => [a.name, ID_ATTRS.has(a.name) ? renameIds(a.value) : a.value] as const)
      .map(([n, v]) => (v === '' ? ` ${n}` : ` ${n}="${escape(v)}"`))
      .join('')
    lines.push(`${pad}<${tag}${attrs}>`)
    if (VOID.has(tag)) return
    const childRaw = raw || RAW.has(tag)
    for (const child of el.childNodes) walk(child, depth + 1, childRaw)
    lines.push(`${pad}</${tag}>`)
  }

  walk(root, 0, false)
  return lines.join('\n')
}
