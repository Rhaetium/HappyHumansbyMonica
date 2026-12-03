import { NextRequest, NextResponse } from 'next/server'
import { handleMcp, type JsonRpcRequest } from '@/lib/agent-mcp'
import { listAgentSettings, writeAgentSettings } from '@/lib/agent-settings-service'
import { listAgentPages, writeAgentDraft } from '@/lib/agent-service'
import { agentDb, requireAgentAuth } from '@/lib/agent-auth'

export const dynamic = 'force-dynamic'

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
  })
  return out.body === undefined ? new NextResponse(null, { status: out.status }) : NextResponse.json(out.body, { status: out.status })
}

// Pas de flux serveur → client : on le dit clairement (le client MCP s'en contente).
export function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: 'POST' } })
}
