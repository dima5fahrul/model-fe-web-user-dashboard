import { describe, expect, it } from 'vitest'
import { normalizeRoot } from './normalize.ts'

function norm(html: string, mask: string[] = []): string {
  const root = document.createElement('div')
  root.id = 'root'
  root.innerHTML = html
  return normalizeRoot(root, mask)
}

describe('normalizeRoot', () => {
  it('drops comments and whitespace-only text between elements (Svelte vs React)', () => {
    expect(norm('<!----><p>x</p> <!--[--><span>y</span><!--]-->\n')).toBe(norm('<p>x</p><span>y</span>'))
  })

  it('trims and collapses whitespace in text', () => {
    expect(norm('<p>  a \n\t b  </p>')).toBe(norm('<p>a b</p>'))
  })

  it('keeps whitespace inside pre, code and textarea', () => {
    expect(norm('<pre>a  b</pre>')).not.toBe(norm('<pre>a b</pre>'))
    expect(norm('<code> x</code>')).not.toBe(norm('<code>x</code>'))
    expect(norm('<textarea>a\n b</textarea>')).not.toBe(norm('<textarea>a b</textarea>'))
  })

  it('sorts attributes by name', () => {
    expect(norm('<a href="/x" class="c" data-k="1">t</a>')).toBe(norm('<a data-k="1" class="c" href="/x">t</a>'))
  })

  it('drops value, checked and selected', () => {
    expect(norm('<input value="a" checked><option selected>o</option>')).toBe(norm('<input><option>o</option>'))
  })

  it('merges adjacent text nodes, also across a comment', () => {
    const react = document.createElement('div')
    react.id = 'root'
    react.append('Kata sandi', ' *')
    expect(normalizeRoot(react)).toBe(norm('Kata sandi *'))
    expect(norm('Kata sandi<!----> *')).toBe(norm('Kata sandi *'))
  })

  it('drops React Router data-discover and an empty class', () => {
    expect(norm('<a data-discover="true" href="/x">x</a><button class="">b</button>')).toBe(norm('<a href="/x">x</a><button>b</button>'))
    expect(norm('<button class="a">b</button>')).not.toBe(norm('<button>b</button>'))
  })

  it('maps React and Svelte generated ids to the same names, including references', () => {
    const react = '<label for="«r0»">L</label><input id="«r0»"><div aria-controls="radix-«r1»-content"></div><ul id="radix-«r1»-content"></ul>'
    const svelte = '<label for="c3">L</label><input id="c3"><div aria-controls="radix-c7-content"></div><ul id="radix-c7-content"></ul>'
    expect(norm(react)).toBe(norm(svelte))
    expect(norm('<p id=":r2:"></p>')).toBe(norm('<p id="_r_5_"></p>'))
  })

  it('keeps fixed ids literal', () => {
    expect(norm('<main id="main-content"></main>')).not.toBe(norm('<main id="content"></main>'))
    expect(norm('<p id="cta1"></p>')).toContain('id="cta1"')
  })

  it('distinguishes a mismatched generated-id reference', () => {
    expect(norm('<label for="«r0»"></label><input id="«r0»"><i id="«r1»"></i>')).not.toBe(norm('<label for="c2"></label><input id="c9"><i id="c2"></i>'))
  })

  it('serializes one tag or text per line, indented', () => {
    expect(norm('<p class="a">hi <b>x</b></p>')).toBe('<div id="root">\n  <p class="a">\n    hi\n    <b>\n      x\n    </b>\n  </p>\n</div>')
  })

  it('replaces the content of masked elements with a placeholder, keeping the element itself', () => {
    const react = '<main id="main-content" class="app-content"><section class="home">React page</section></main><footer>f</footer>'
    const svelte = '<main id="main-content" class="app-content"><p>placeholder</p><!----></main><footer>f</footer>'
    expect(norm(react, ['main'])).toBe(norm(svelte, ['main']))
    expect(norm(react, ['main'])).toContain('<main class="app-content" id="main-content">\n    [masked]\n  </main>')
    expect(norm(react, ['main'])).not.toBe(norm(svelte.replace('app-content', 'other'), ['main']))
    expect(norm(react)).not.toBe(norm(svelte))
  })

  it('does not touch the original DOM when masking', () => {
    const root = document.createElement('div')
    root.innerHTML = '<main><b>x</b></main>'
    normalizeRoot(root, ['main'])
    expect(root.innerHTML).toBe('<main><b>x</b></main>')
  })
})
