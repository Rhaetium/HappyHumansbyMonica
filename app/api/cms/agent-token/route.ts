import { NextRequest, NextResponse } from 'next/server'
import { requireCmsAuth } from '@/lib/cms-auth'
import { encryptSecret, secretBoxSecret } from '@/lib/secret-box'
import { AGENT_TOKEN_DATE_KV_KEY, AGENT_TOKEN_KV_KEY, generateAgentToken, hashAgentToken } from '@/lib/agent-api'
import { agentDb } from '@/lib/agent-auth'

export const dynamic = 'force-dynamic'

/** GET : un jeton existe-t-il ? (jamais sa valeur) · POST : en crée un nouveau (remplace l'ancien, affiché une seule fois) · DELETE : le révoque. */
export async function GET(req: NextRequest) {
  const denied = requireCmsAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 })
  const { data } = await db.from('cms_settings_kv').select('key, value').in('key', [AGENT_TOKEN_KV_KEY, AGENT_TOKEN_DATE_KV_KEY])
  const map = Object.fromEntries((data ?? []).map((r: { key: string; value: string }) => [r.key, r.value]))
  return NextResponse.json({ active: !!map[AGENT_TOKEN_KV_KEY], createdAt: map[AGENT_TOKEN_DATE_KV_KEY] ?? null })
}

export async function POST(req: NextRequest) {
  const denied = requireCmsAuth(req)
  if (denied) return denied
  const db = agentDb()
  const secret = secretBoxSecret()
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 })
  if (!secret) return NextResponse.json({ error: 'Définissez d’abord CMS_PASSWORD dans Vercel.' }, { status: 503 })
  const token = generateAgentToken()
  const now = new Date().toISOString()
  const { error } = await db.from('cms_settings_kv').upsert([
    { key: AGENT_TOKEN_KV_KEY, value: encryptSecret(hashAgentToken(token), secret), updated_at: now },
    { key: AGENT_TOKEN_DATE_KV_KEY, value: now, updated_at: now },
  ], { onConflict: 'key' })
  if (error) return NextResponse.json({ error: 'Enregistrement impossible' }, { status: 500 })
  return NextResponse.json({ token, createdAt: now }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function DELETE(req: NextRequest) {
  const denied = requireCmsAuth(req)
  if (denied) return denied
  const db = agentDb()
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 })
  const { error } = await db.from('cms_settings_kv').delete().in('key', [AGENT_TOKEN_KV_KEY, AGENT_TOKEN_DATE_KV_KEY])
  if (error) return NextResponse.json({ error: 'Suppression impossible' }, { status: 500 })
  return NextResponse.json({ success: true })
}
