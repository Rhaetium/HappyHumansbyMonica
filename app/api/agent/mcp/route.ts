import { NextRequest, NextResponse } from 'next/server'
import { handleMcp, type JsonRpcRequest } from '@/lib/agent-mcp'
import { listAgentSettings, writeAgentSettings } from '@/lib/agent-settings-service'
import { listAgentPages, writeAgentDraft } from '@/lib/agent-service'
import { agentDb, requireAgentAuth } from '@/lib/agent-auth'
import { createCustomPageForAgent, getCustomPageForAgent, listCustomPagesForAgent, updateCustomPageForAgent } from '@/lib/agent-pages'
import { createArticleForAgent, listArticlesForAgent } from '@/lib/agent-articles'
import { getStructuresForAgent, proposeStructure } from '@/lib/agent-structure'
import { loadConnectionEnv } from '@/lib/connections'
import { SearchConsoleApiError, fetchSearchConsoleStats, loadGscCredentials } from '@/lib/search-console-api'
import { SEARCH_CONSOLE_PROPERTY_DEFAULT } from '@/lib/search-console'
import { getKvSettings } from '@/lib/cms-settings-server'
import { loadSupabaseKpis, loadVercelKpis } from '@/lib/site-kpis'
import { VercelAdminError, getProjectStatus, loadVercelConfig, redeployProduction } from '@/lib/vercel-admin'

export const dynamic = 'force-dynamic'

const HOSTING_NOT_SET = 'L’hébergement n’est pas branché : Monica doit d’abord enregistrer le jeton et le projet Vercel dans Connexions → Hébergement.'
async function hosting<T>(run: (cfg: NonNullable<Awaited<ReturnType<typeof loadVercelConfig>>>) => Promise<T>) {
  const cfg = await loadVercelConfig()
  if (!cfg) return { ok: false as const, text: HOSTING_NOT_SET }
  try {
    return { ok: true as const, text: JSON.stringify(await run(cfg)) }
  } catch (e) {
    return { ok: false as const, text: e instanceof VercelAdminError ? e.message : 'Action impossible.' }
  }
}

/** Serveur MCP (HTTP) : « https://<site>/api/agent/mcp » avec l'en-tête Authorization: Bearer hhag_… (jeton créé dans Connexions). */
export async function POST(req: NextRequest) {
  const denied = await requireAgentAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })

  const raw = await req.text()
  if (raw.length > 200_000) return NextResponse.json({ error: 'Demande trop grosse' }, { status: 413 })
  let msg: JsonRpcRequest
  try { msg = JSON.parse(raw) } catch { return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON invalide' } }) }

  const out = await handleMcp(msg, {
    listPages: async page => {
      const r = await listAgentPages(db, page)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    updateDraft: async args => {
      const r = await writeAgentDraft(db, args)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: [r.error, ...(r.details ?? [])].join(' — ') }
    },
    listSettings: async () => {
      const r = await listAgentSettings(db)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    updateSettings: async args => {
      const r = await writeAgentSettings(db, args)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: [r.error, ...(r.details ?? [])].join(' — ') }
    },
    listCustomPages: async () => {
      const r = await listCustomPagesForAgent(db)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    createCustomPage: async args => {
      const r = await createCustomPageForAgent(db, args)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    getCustomPage: async args => {
      const r = await getCustomPageForAgent(db, args)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    updateCustomPage: async args => {
      const r = await updateCustomPageForAgent(db, args)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    getMenuRedirects: async () => {
      const r = await getStructuresForAgent(db)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    proposeMenu: async items => {
      const r = await proposeStructure(db, 'menu', items)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    proposeRedirects: async rules => {
      const r = await proposeStructure(db, 'redirects', rules)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    listArticles: async () => {
      const r = await listArticlesForAgent(db)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    createArticle: async args => {
      const r = await createArticleForAgent(db, args)
      return r.ok ? { ok: true, text: JSON.stringify(r.value) } : { ok: false, text: r.error }
    },
    siteKpis: async () => {
      const cfg = await loadVercelConfig()
      const vercel = cfg ? await loadVercelKpis(cfg).catch(() => null) : null
      return { ok: true, text: JSON.stringify({ supabase: await loadSupabaseKpis(db), vercel, vercelConfigured: !!cfg }) }
    },
    searchConsoleStats: async days => {
      const credentials = loadGscCredentials(await loadConnectionEnv())
      if (!credentials) return { ok: false, text: 'Search Console n’est pas branché : Monica doit enregistrer le compte de service dans Connexions → Google Search Console.' }
      const kv = await getKvSettings()
      try {
        const stats = await fetchSearchConsoleStats({ credentials, siteUrl: (kv.gsc_property || SEARCH_CONSOLE_PROPERTY_DEFAULT).trim(), days: days === 7 || days === 90 ? days : 28 })
        return { ok: true, text: JSON.stringify(stats) }
      } catch (e) {
        return { ok: false, text: e instanceof SearchConsoleApiError ? [e.message, e.hint].filter(Boolean).join(' — ') : 'Impossible de lire Search Console pour le moment.' }
      }
    },
    hostingStatus: () => hosting(getProjectStatus),
    redeploySite: () => hosting(async cfg => ({ ...(await redeployProduction(cfg)), message: 'Redéploiement lancé (même code, aucun nouveau contenu). Comptez 1 à 2 minutes.' })),
  })
  return out.body === undefined ? new NextResponse(null, { status: out.status }) : NextResponse.json(out.body, { status: out.status })
}

// Pas de flux serveur → client : on le dit clairement (le client MCP s'en contente).
export function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: 'POST' } })
}
