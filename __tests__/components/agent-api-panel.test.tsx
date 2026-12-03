// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import AgentApiPanel from '@/components/cms/admin/AgentApiPanel'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLElement | null = null
afterEach(() => { act(() => root?.unmount()); host?.remove(); root = null; host = null; vi.unstubAllGlobals() })

const json = (body: unknown, ok = true) => Promise.resolve({ ok, json: async () => body } as Response)
const flush = () => act(async () => { await new Promise(r => setTimeout(r, 20)) })
const button = (label: string) => [...host!.querySelectorAll('button')].find(b => b.textContent === label) as HTMLButtonElement

async function mount() {
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => { root!.render(<AgentApiPanel />) })
  await flush()
}

describe('AgentApiPanel', () => {
  it('affiche les propositions avec le texte actuel et publie une proposition en un clic', async () => {
    const calls: { url: string; body?: string }[] = []
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body as string | undefined })
      if (url === '/api/cms/agent-token') return json({ active: true, createdAt: '2026-12-01T10:00:00Z' })
      if (url === '/api/cms/agent-drafts') return json({ items: [{ page: 'coaching', pageLabel: 'Coaching', key: 'seo_title', label: 'Titre Google', current: 'Ancien titre', proposed: 'Nouveau titre' }] })
      if (url === '/api/cms/publish') return json({ success: true })
      return json({}, false)
    }))
    await mount()
    expect(host!.textContent).toContain('Nouveau titre')
    expect(host!.textContent).toContain('Ancien titre')
    expect(host!.textContent).toContain('Connecté')
    await act(async () => { button('Publier').click() })
    await flush()
    const publish = calls.find(c => c.url === '/api/cms/publish')
    expect(JSON.parse(publish!.body!)).toEqual({ page: 'coaching', action: 'publish', keys: ['seo_title'] })
  })

  it('montre le jeton après la connexion, avec l\'adresse à copier', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/cms/agent-token' && init?.method === 'POST') return json({ token: 'hhag_abc123', createdAt: '2026-12-03T10:00:00Z' })
      if (url === '/api/cms/agent-token') return json({ active: false, createdAt: null })
      if (url === '/api/cms/agent-drafts') return json({ items: [] })
      return json({}, false)
    }))
    await mount()
    expect(host!.textContent).toContain('Aucune proposition en attente.')
    await act(async () => { button('Connecter l’outil').click() })
    await flush()
    const values = [...host!.querySelectorAll('input')].map(i => i.value)
    expect(values).toContain('hhag_abc123')
    expect(values.some(v => v.endsWith('/api/agent/mcp'))).toBe(true)
  })
})
