import { NextRequest, NextResponse } from 'next/server'
import { PAGES_CONFIG } from '@/components/cms/admin/config'
import { writableFields } from '@/lib/agent-api'
import { agentDb, requireAgentAuth } from '@/lib/agent-auth'
import { draftPage } from '@/lib/cms-drafts'

export const dynamic = 'force-dynamic'

/**
 * GET /api/agent/pages[?page=home]  (Authorization: Bearer hhag_…)
 * Liste les champs modifiables (clé, libellé, type) et leur valeur actuelle : « published » = valeur en ligne,
 * « draft » = modification en attente de publication ; null = valeur par défaut du site (voir la page publique).
 */
export async function GET(req: NextRequest) {
  const denied = await requireAgentAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })

  const fieldsByPage = writableFields(PAGES_CONFIG as never)
  const only = new URL(req.url).searchParams.get('page')
  const pages = Object.keys(fieldsByPage).filter(p => !only || p === only)
  if (only && pages.length === 0) return NextResponse.json({ error: 'Page inconnue' }, { status: 404 })

  const names = pages.flatMap(p => [p, draftPage(p)])
  const { data, error } = await db.from('site_content').select('page, block_key, value').in('page', names)
  if (error) return NextResponse.json({ error: 'Lecture impossible' }, { status: 500 })
  const rows = (data ?? []) as { page: string; block_key: string; value: string | null }[]
  const find = (page: string, key: string) => rows.find(r => r.page === page && r.block_key === key)?.value ?? null

  return NextResponse.json({
    pages: pages.map(p => ({
      page: p,
      label: (PAGES_CONFIG as Record<string, { label: string }>)[p].label,
      fields: fieldsByPage[p].map(f => ({
        key: f.key, label: f.label, type: f.type,
        ...(f.options ? { options: f.options } : {}),
        published: find(p, f.key), draft: find(draftPage(p), f.key),
      })),
    })),
  })
}
