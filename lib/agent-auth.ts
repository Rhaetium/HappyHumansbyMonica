// Authentification serveur de l'API « agent » : jeton Bearer comparé à l'empreinte enregistrée dans le CMS.
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { decryptSecret, secretBoxSecret } from '@/lib/secret-box'
import { clearFailures, clientKey, recordFailure, retryAfterSeconds, type RateStore } from '@/lib/rate-limit'
import { AGENT_TOKEN_KV_KEY, bearerToken, tokenMatchesHash } from '@/lib/agent-api'

// Limites (au mieux : mémoire de l'instance, voir lib/rate-limit.ts) :
//  • 5 jetons faux en 15 min depuis une même adresse → 429 ;
//  • 120 appels par minute et par adresse, pour qu'un outil emballé ne sature pas le site.
const volumeStore: RateStore = new Map()
const VOLUME_MAX = 120
const VOLUME_WINDOW_MS = 60_000
const failureStore: RateStore = new Map()
const tooMany = (seconds: number) =>
  NextResponse.json({ error: 'Trop de requêtes, réessayez plus tard.' }, { status: 429, headers: { 'Retry-After': String(seconds) } })

export function agentDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key) : null
}

/** Renvoie une réponse d'erreur si l'appel n'est pas autorisé, sinon null. Les refus sont volontairement vagues et lents. */
export async function requireAgentAuth(req: Request): Promise<NextResponse | null> {
  const ip = `agent:${clientKey(req.headers)}`
  const blocked = retryAfterSeconds(ip, Date.now(), failureStore)
  if (blocked) return tooMany(blocked)
  const busy = retryAfterSeconds(ip, Date.now(), volumeStore, VOLUME_MAX)
  if (busy) return tooMany(busy)
  recordFailure(ip, Date.now(), volumeStore, VOLUME_WINDOW_MS)
  const token = bearerToken(req.headers.get('authorization'))
  const refuse = async () => {
    recordFailure(ip, Date.now(), failureStore)
    await new Promise(r => setTimeout(r, 400))
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } })
  }
  if (!token) return refuse()
  const db = agentDb()
  const secret = secretBoxSecret()
  if (!db || !secret) return NextResponse.json({ error: 'API agent indisponible' }, { status: 503 })
  const { data } = await db.from('cms_settings_kv').select('value').eq('key', AGENT_TOKEN_KV_KEY).maybeSingle()
  const hash = data?.value ? decryptSecret(String(data.value), secret) : null
  if (!tokenMatchesHash(token, hash)) return refuse()
  clearFailures(ip, failureStore)
  return null
}
