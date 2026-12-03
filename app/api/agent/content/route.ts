import { NextRequest, NextResponse } from 'next/server'
import { PAGES_CONFIG } from '@/components/cms/admin/config'
import { validateAgentWrite } from '@/lib/agent-api'
import { agentDb, requireAgentAuth } from '@/lib/agent-auth'
import { draftPage } from '@/lib/cms-drafts'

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

  const check = validateAgentWrite(PAGES_CONFIG as never, body)
  if (!check.ok) return NextResponse.json({ error: 'Demande refusée', details: check.errors }, { status: 400 })

  const rows = Object.entries(check.values).map(([block_key, value]) => ({ page: draftPage(check.page), block_key, value }))
  const { error } = await db.from('site_content').upsert(rows, { onConflict: 'page,block_key' })
  if (error) return NextResponse.json({ error: 'Écriture impossible' }, { status: 500 })
  return NextResponse.json({
    success: true, draft: true, page: check.page, saved: rows.length,
    next: 'Brouillon enregistré. Rien n’est en ligne tant que Monica n’a pas cliqué sur « Publier » dans l’admin.',
  })
}
