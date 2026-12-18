import { readVitrine, VITRINE_KEYS, type VitrineSettings } from './vitrine'

/**
 * Lecture du mode vitrine pour le proxy (chaque requête passe par là) : gardée 30 secondes en mémoire.
 * Base indisponible : on garde le dernier état connu (ou mode coupé) ; le site ne casse jamais.
 */
const TTL_MS = 30_000
let cache: { at: number; v: VitrineSettings } | null = null
let inflight: Promise<VitrineSettings> | null = null
const OFF: VitrineSettings = { on: false, home: '', keep: [] }

async function fetchVitrine(): Promise<VitrineSettings> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return OFF
  const res = await fetch(
    `${url}/rest/v1/cms_settings_kv?select=key,value&key=in.(${VITRINE_KEYS.join(',')})`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store', signal: AbortSignal.timeout(2500) },
  )
  if (!res.ok) throw new Error(`mode vitrine : ${res.status}`)
  const rows = (await res.json()) as { key: string; value: string | null }[]
  const kv: Record<string, string> = {}
  for (const r of rows) if (r && typeof r.key === 'string') kv[r.key] = r.value ?? ''
  return readVitrine(kv)
}

export async function getVitrine(): Promise<VitrineSettings> {
  const now = Date.now()
  if (cache && now - cache.at < TTL_MS) return cache.v
  inflight ??= fetchVitrine()
    .then(v => { cache = { at: Date.now(), v }; return v })
    .catch(() => { cache = { at: Date.now(), v: cache?.v ?? OFF }; return cache.v })
    .finally(() => { inflight = null })
  return inflight
}

/** Pour les tests. */
export function resetVitrineCache() { cache = null; inflight = null }
