import { NextRequest, NextResponse } from 'next/server'
import { listAgentSettings, writeAgentSettings } from '@/lib/agent-settings-service'
import { agentDb, requireAgentAuth } from '@/lib/agent-auth'

export const dynamic = 'force-dynamic'

/** GET /api/agent/settings : réglages modifiables (look, logos, visibilité, SEO, GEO…) avec valeur actuelle, défaut et proposition en attente. */
export async function GET(req: NextRequest) {
  const denied = await requireAgentAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })
  const r = await listAgentSettings(db)
  return r.ok ? NextResponse.json(r.value) : NextResponse.json({ error: r.error }, { status: r.status })
}

/** PUT /api/agent/settings { "settings": { "theme_accent": "#c9a96e" } } : proposition mise en attente (appliquée après « Publier »). */
export async function PUT(req: NextRequest) {
  const denied = await requireAgentAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })
  const raw = await req.text()
  if (raw.length > 200_000) return NextResponse.json({ error: 'Demande trop grosse' }, { status: 413 })
  let body: unknown
  try { body = JSON.parse(raw) } catch { return NextResponse.json({ error: 'JSON invalide' }, { status: 400 }) }
  const r = await writeAgentSettings(db, body)
  return r.ok
    ? NextResponse.json({ success: true, pending: true, ...r.value })
    : NextResponse.json({ error: r.error, ...(r.details ? { details: r.details } : {}) }, { status: r.status })
}
