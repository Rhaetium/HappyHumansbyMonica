import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireCmsAuth } from '@/lib/cms-auth'
import { decidePendingSettings } from '@/lib/agent-settings-service'
import { agentDb } from '@/lib/agent-auth'

export const dynamic = 'force-dynamic'

/** POST { keys: string[], action: 'publish' | 'discard' } : applique ou rejette des réglages proposés par un agent. */
export async function POST(req: NextRequest) {
  const denied = requireCmsAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 })
  const body = (await req.json().catch(() => ({}))) as { keys?: unknown; action?: unknown }
  const keys = Array.isArray(body.keys) ? body.keys.filter((k): k is string => typeof k === 'string') : []
  if (body.action !== 'publish' && body.action !== 'discard') return NextResponse.json({ error: 'action inconnue' }, { status: 400 })
  const r = await decidePendingSettings(db, keys, body.action)
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status })
  if (body.action === 'publish') { try { revalidatePath('/', 'layout') } catch { /* la page se régénère seule */ } }
  return NextResponse.json({ success: true, [body.action === 'publish' ? 'published' : 'discarded']: r.value.count })
}
