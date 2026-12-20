import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireCmsAuth } from '@/lib/cms-auth'
import { agentDb } from '@/lib/agent-auth'
import { decideStructure, isStructureId } from '@/lib/agent-structure'

export const dynamic = 'force-dynamic'

/** POST { targets: ('menu'|'redirects')[], action: 'publish' | 'discard' } : applique ou rejette le menu / les redirections proposés par un agent. */
export async function POST(req: NextRequest) {
  const denied = requireCmsAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 })
  const body = (await req.json().catch(() => ({}))) as { targets?: unknown; action?: unknown }
  const targets = Array.isArray(body.targets) ? body.targets.filter(isStructureId) : []
  if (body.action !== 'publish' && body.action !== 'discard') return NextResponse.json({ error: 'action inconnue' }, { status: 400 })
  const r = await decideStructure(db, targets, body.action)
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status })
  if (body.action === 'publish') { try { revalidatePath('/', 'layout') } catch { /* la page se régénère seule */ } }
  return NextResponse.json({ success: true, count: r.value.count })
}
