import { NextRequest, NextResponse } from 'next/server'
import { PAGES_CONFIG } from '@/components/cms/admin/config'
import { requireCmsAuth } from '@/lib/cms-auth'
import { writableFields } from '@/lib/agent-api'
import { buildReviewItems } from '@/lib/agent-review'
import { agentDb } from '@/lib/agent-auth'
import { DEFAULTS_BY_PAGE } from '@/lib/cms-defaults/by-page'
import { draftPage } from '@/lib/cms-drafts'

export const dynamic = 'force-dynamic'

/** GET : brouillons en attente (proposés par un agent ou par vous), avec le texte actuel, pour les relire dans l'admin. */
export async function GET(req: NextRequest) {
  const denied = requireCmsAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 })
  const pages = Object.keys(writableFields(PAGES_CONFIG as never))
  const { data, error } = await db.from('site_content').select('page, block_key, value').in('page', pages.flatMap(p => [p, draftPage(p)]))
  if (error) return NextResponse.json({ error: 'Lecture impossible' }, { status: 500 })
  const rows = (data ?? []) as { page: string; block_key: string; value: string | null }[]
  const items = buildReviewItems(PAGES_CONFIG as never, rows.filter(r => !r.page.startsWith('draft:')), rows.filter(r => r.page.startsWith('draft:')), DEFAULTS_BY_PAGE)
  return NextResponse.json({ items }, { headers: { 'Cache-Control': 'no-store' } })
}
