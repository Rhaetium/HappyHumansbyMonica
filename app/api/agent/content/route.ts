import { NextRequest, NextResponse } from 'next/server'
import { writeAgentDraft } from '@/lib/agent-service'
import { agentDb, requireAgentAuth } from '@/lib/agent-auth'

export const dynamic = 'force-dynamic'

/**
 * PUT /api/agent/content  (Authorization: Bearer hhag_…)
 * Corps : { "page": "coaching", "fields": { "seo_title": "…", "seo_description": "…" } }
 * Écrit dans le BROUILLON uniquement : le site public ne change pas. Monica relit puis clique sur « Publier » dans l'admin.
 */
export async function PUT(req: NextRequest) {
  const denied = await requireAgentAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })

  const raw = await req.text()
  if (raw.length > 200_000) return NextResponse.json({ error: 'Demande trop grosse' }, { status: 413 })
  let body: unknown
  try { body = JSON.parse(raw) } catch { return NextResponse.json({ error: 'JSON invalide' }, { status: 400 }) }

  const r = await writeAgentDraft(db, body)
  return r.ok
    ? NextResponse.json({ success: true, draft: true, ...r.value })
    : NextResponse.json({ error: r.error, ...(r.details ? { details: r.details } : {}) }, { status: r.status })
}
