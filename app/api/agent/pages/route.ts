import { NextRequest, NextResponse } from 'next/server'
import { listAgentPages } from '@/lib/agent-service'
import { agentDb, requireAgentAuth } from '@/lib/agent-auth'

export const dynamic = 'force-dynamic'

/**
 * GET /api/agent/pages[?page=home]  (Authorization: Bearer hhag_…)
 * Liste les champs modifiables (clé, libellé, type) avec : « published » = valeur enregistrée dans le CMS,
 * « draft » = modification en attente de publication, « default » = texte du site tant que rien n'est enregistré.
 * Le texte réellement affiché est : published, sinon default.
 */
export async function GET(req: NextRequest) {
  const denied = await requireAgentAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })
  const r = await listAgentPages(db, new URL(req.url).searchParams.get('page'))
  return r.ok ? NextResponse.json(r.value) : NextResponse.json({ error: r.error }, { status: r.status })
}
