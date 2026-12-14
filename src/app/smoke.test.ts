import { mount, unmount } from 'svelte'
import { afterEach, expect, test } from 'vitest'
import App from './App.svelte'

afterEach(() => {
  document.body.innerHTML = ''
})

test('App mounts into #root and renders ok', () => {
  const root = document.createElement('div')
  root.id = 'root'
  document.body.appendChild(root)
  const app = mount(App, { target: root })
  expect(document.querySelector('#root')?.textContent).toBe('ok')
  unmount(app)
})
