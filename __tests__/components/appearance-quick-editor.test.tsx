// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import AppearanceQuickEditor from '@/components/cms/AppearanceQuickEditor'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLElement | null = null
afterEach(() => { act(() => root?.unmount()); host?.remove(); root = null; host = null; vi.unstubAllGlobals() })
const flush = () => act(async () => { await new Promise(r => setTimeout(r, 20)) })

describe('AppearanceQuickEditor (en direct)', () => {
  it('applique tout de suite le changement sur la page et l\'enregistre', async () => {
    const puts: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') { puts.push(String(init.body)); return { ok: true, json: async () => ({}) } as Response }
      return { ok: true, json: async () => ({ settings: [{ key: 'ui_button', value: 'pill' }] }) } as Response
    }))
    host = document.createElement('div'); document.body.appendChild(host)
    root = createRoot(host)
    await act(async () => { root!.render(<AppearanceQuickEditor />) })
    await flush()

    const select = host.querySelector('#qa-ui_button') as HTMLSelectElement
    expect(select).toBeTruthy()
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
      setter.call(select, 'square')
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await flush()
    expect(document.documentElement.getAttribute('data-ui-button')).toBe('square')
    expect(puts.map(p => JSON.parse(p))).toContainEqual({ updates: [{ key: 'ui_button', value: 'square' }] })
    expect(host.textContent).toContain('Enregistré')
  })
})
