// Serveur MCP minimal (JSON-RPC 2.0 sur HTTP, sans état) pour que Searchable ou un assistant IA compatible MCP
// utilise l'API agent comme des « outils ». Mêmes règles que le REST : jeton Bearer, brouillon uniquement.
export const MCP_PROTOCOL_VERSION = '2025-03-26'

export const MCP_TOOLS = [
  {
    name: 'list_pages',
    description: 'Liste les champs de texte modifiables du site Happy Humans (clé, libellé, type) avec la valeur en ligne (published), le brouillon en attente (draft) et le texte par défaut (default). Le texte affiché est published, sinon default.',
    inputSchema: { type: 'object', properties: { page: { type: 'string', description: 'Limiter à une page, ex. coaching, home, a-propos' } } },
  },
  {
    name: 'update_draft',
    description: 'Propose des textes pour une page : écrit dans le BROUILLON (rien n’est publié ; Monica relit puis publie dans l’admin). Champs : texte, image (https ou chemin du site) ou choix, pas de HTML libre.',
    inputSchema: {
      type: 'object', required: ['page', 'fields'],
      properties: {
        page: { type: 'string', description: 'Ex. coaching' },
        fields: { type: 'object', additionalProperties: { type: 'string' }, description: 'Clé du champ → nouveau texte, ex. { "seo_title": "…" }' },
      },
    },
  },
  {
    name: 'list_settings',
    description: 'Liste les réglages modifiables du site (couleurs et thème, logos, forme des boutons, bandeaux, visibilité des pages et indexation, SEO, GEO) avec la valeur actuelle (current), le défaut (default) et une proposition en attente (pending).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_settings',
    description: 'Propose des réglages (look, logos, visibilité, SEO…). Mis EN ATTENTE : rien ne change sur le site tant que Monica n\u2019a pas cliqué sur « Publier » dans l\u2019admin. Couleurs en #hex, images en https:// ou chemin du site.',
    inputSchema: {
      type: 'object', required: ['settings'],
      properties: { settings: { type: 'object', additionalProperties: { type: 'string' }, description: 'Clé du réglage → valeur, ex. { "theme_accent": "#c9a96e", "ui_button": "rounded" }' } },
    },
  },
] as const

export type JsonRpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> }
export type McpOutcome = { status: number; body?: unknown }

type Handlers = {
  listPages: (page?: string) => Promise<{ ok: boolean; text: string }>
  updateDraft: (args: unknown) => Promise<{ ok: boolean; text: string }>
  listSettings: () => Promise<{ ok: boolean; text: string }>
  updateSettings: (args: unknown) => Promise<{ ok: boolean; text: string }>
}

export async function handleMcp(msg: JsonRpcRequest, h: Handlers): Promise<McpOutcome> {
  const id = msg.id ?? null
  const reply = (result: unknown) => ({ status: 200, body: { jsonrpc: '2.0', id, result } })
  const fail = (code: number, message: string) => ({ status: 200, body: { jsonrpc: '2.0', id, error: { code, message } } })

  if (msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(-32600, 'Requête invalide')
  if (msg.id === undefined) return { status: 202 } // notification (ex. notifications/initialized) : pas de réponse
  switch (msg.method) {
    case 'initialize':
      return reply({
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'happy-humans-cms', version: '1.0.0' },
        instructions: 'Propose des textes SEO/GEO dans le brouillon du CMS Happy Humans. Rien n’est publié sans validation de Monica.',
      })
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({ tools: MCP_TOOLS })
    case 'tools/call': {
      const name = msg.params?.name
      const args = msg.params?.arguments
      if (name === 'list_pages') {
        const page = args && typeof args === 'object' && typeof (args as { page?: unknown }).page === 'string' ? (args as { page: string }).page : undefined
        const r = await h.listPages(page)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'update_draft') {
        const r = await h.updateDraft(args)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'list_settings' || name === 'update_settings') {
        const r = name === 'list_settings' ? await h.listSettings() : await h.updateSettings(args)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      return fail(-32602, 'Outil inconnu')
    }
    default:
      return fail(-32601, 'Méthode inconnue')
  }
}
