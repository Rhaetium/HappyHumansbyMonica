// Authentification serveur de l'API « agent » : jeton Bearer comparé à l'empreinte enregistrée dans le CMS.
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { decryptSecret, secretBoxSecret } from '@/lib/secret-box'
import { AGENT_TOKEN_KV_KEY, bearerToken, tokenMatchesHash } from '@/lib/agent-api'

export function agentDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key) : null
}

/** Renvoie une réponse d'erreur si l'appel n'est pas autorisé, sinon null. Les refus sont volontairement vagues et lents. */
export async function requireAgentAuth(req: Request): Promise<NextResponse | null> {
  const token = bearerToken(req.headers.get('authorization'))
  const refuse = async () => {
    await new Promise(r => setTimeout(r, 400))
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } })
  }
  if (!token) return refuse()
  const db = agentDb()
  const secret = secretBoxSecret()
  if (!db || !secret) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })
  const { data } = await db.from('cms_settings_kv').select('value').eq('key', AGENT_TOKEN_KV_KEY).maybeSingle()
  const hash = data?.value ? decryptSecret(String(data.value), secret) : null
  return tokenMatchesHash(token, hash) ? null : refuse()
}
