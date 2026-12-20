import { describe, it, expect, vi } from 'vitest'
import { handleMcp, MCP_TOOLS } from '@/lib/agent-mcp'
import { DEFAULTS_BY_PAGE } from '@/lib/cms-defaults/by-page'
import { PAGES_CONFIG } from '@/components/cms/admin/config'

const handlers = () => ({
  listPages: vi.fn(async () => ({ ok: true, text: '{"pages":[]}' })),
  updateDraft: vi.fn(async () => ({ ok: false, text: 'Demande refusée — Champ inconnu' })),
  listSettings: vi.fn(async () => ({ ok: true, text: '{}' })),
  updateSettings: vi.fn(async () => ({ ok: true, text: '{}' })),
  hostingStatus: vi.fn(async () => ({ ok: true, text: '{"rootDirectory":"vitrine"}' })),
  redeploySite: vi.fn(async () => ({ ok: false, text: 'non branché' })),
  listCustomPages: vi.fn(async () => ({ ok: true, text: '{"pages":[]}' })),
  createCustomPage: vi.fn(async () => ({ ok: true, text: '{}' })),
  getCustomPage: vi.fn(async () => ({ ok: true, text: '{}' })),
  updateCustomPage: vi.fn(async () => ({ ok: true, text: '{}' })),
  getMenuRedirects: vi.fn(async () => ({ ok: true, text: '{}' })),
  proposeMenu: vi.fn(async () => ({ ok: true, text: '{}' })),
  proposeRedirects: vi.fn(async () => ({ ok: true, text: '{}' })),
  listArticles: vi.fn(async () => ({ ok: true, text: '{}' })),
  createArticle: vi.fn(async () => ({ ok: true, text: '{}' })),
})

describe('serveur MCP', () => {
  it('initialize, ping, liste des outils', async () => {
    const h = handlers()
    const init = await handleMcp({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }, h)
    expect((init.body as { result: { capabilities: object } }).result.capabilities).toEqual({ tools: {} })
    expect((await handleMcp({ jsonrpc: '2.0', id: 2, method: 'ping' }, h)).status).toBe(200)
    const list = await handleMcp({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, h)
    expect((list.body as { result: { tools: unknown[] } }).result.tools).toHaveLength(MCP_TOOLS.length)
  })
  it('une notification ne reçoit pas de réponse', async () => {
    expect(await handleMcp({ jsonrpc: '2.0', method: 'notifications/initialized' }, handlers())).toEqual({ status: 202 })
  })
  it('appelle les outils et signale les erreurs', async () => {
    const h = handlers()
    const ok = await handleMcp({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'list_pages', arguments: { page: 'coaching' } } }, h)
    expect(h.listPages).toHaveBeenCalledWith('coaching')
    expect((ok.body as { result: { isError: boolean } }).result.isError).toBe(false)
    const bad = await handleMcp({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'update_draft', arguments: { page: 'x', fields: {} } } }, h)
    expect((bad.body as { result: { isError: boolean } }).result.isError).toBe(true)
  })
  it('expose l\u2019état et le redéploiement de l\u2019hébergement', async () => {
    const h = handlers()
    expect(MCP_TOOLS.map(t => t.name)).toEqual(expect.arrayContaining(['hosting_status', 'redeploy_site', 'site_kpis', 'search_console_stats']))
    const st = await handleMcp({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'hosting_status' } }, h)
    expect(h.hostingStatus).toHaveBeenCalled()
    expect((st.body as { result: { isError: boolean } }).result.isError).toBe(false)
    const rd = await handleMcp({ jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'redeploy_site' } }, h)
    expect(h.redeploySite).toHaveBeenCalled()
    expect((rd.body as { result: { isError: boolean } }).result.isError).toBe(true)
  })
  it('refuse un outil, une méthode ou une requête inconnus', async () => {
    const h = handlers()
    for (const msg of [
      { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'delete_everything' } },
      { jsonrpc: '2.0', id: 7, method: 'resources/list' },
      { id: 8, method: 'ping' },
    ]) {
      expect((await handleMcp(msg, h)).body).toHaveProperty('error')
    }
  })
})

describe('textes par défaut pour l\'API agent', () => {
  it('chaque page de l\'admin dont les champs ont un défaut dans le code est reliée', () => {
    for (const page of Object.keys(PAGES_CONFIG)) expect(DEFAULTS_BY_PAGE, `page ${page}`).toHaveProperty(page)
  })
})
